#!/usr/bin/env python3
"""Extract two locally supplied WordPress-like article captures into a draft manifest; no HTTP."""
import argparse, gzip, hashlib, json, re, sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

VOID={'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
class Node:
 def __init__(self,tag,attrs=(),parent=None): self.tag=tag; self.attrs=dict(attrs); self.parent=parent; self.children=[]
class Parser(HTMLParser):
 def __init__(self): super().__init__(convert_charrefs=True); self.root=Node('#document'); self.stack=[self.root]
 def handle_starttag(self,tag,attrs):
  node=Node(tag,attrs,self.stack[-1]);self.stack[-1].children.append(node)
  if tag not in VOID:self.stack.append(node)
 def handle_startendtag(self,tag,attrs):self.stack[-1].children.append(Node(tag,attrs,self.stack[-1]))
 def handle_endtag(self,tag):
  for i in range(len(self.stack)-1,0,-1):
   if self.stack[i].tag==tag:self.stack=self.stack[:i];return
 def handle_data(self,data):self.stack[-1].children.append(data)
 def handle_comment(self,data):self.stack[-1].children.append(Node('#comment',[('text',data)],self.stack[-1]))
def walk(node):
 yield node
 for child in node.children:
  if isinstance(child,Node):yield from walk(child)
def klass(node,word):return word in node.attrs.get('class','').split()
def text(node):return ''.join(c if isinstance(c,str) else text(c) for c in node.children if isinstance(c,str) or c.tag!='#comment')
def origin_value(value):
 u=urlsplit(value)
 if u.scheme!='https' or not u.hostname or u.username or u.password or u.path or u.query or u.fragment:raise ValueError('Origin must be an exact HTTPS origin')
 return u.scheme,u.netloc.lower()
def safe_path(value):
 if not value.startswith('/') or value.startswith('//') or re.search(r'[\\\x00-\x20\x7f]',value) or re.search(r'%(?:2f|5c|2e|0[0-9a-f]|1[0-9a-f]|20|7f)',value,re.I) or re.search(r'%(?![0-9a-f]{2})',value,re.I) or re.search(r'(?:^|/)\.{1,2}(?:/|$|[?#])',value):raise ValueError('Unsafe local path')
 return value
def image_path(url,origin,assets):
 p=urlsplit(url)
 if (p.scheme,p.netloc.lower())!=origin or p.username or p.password or p.query or p.fragment or not p.path.startswith('/wp-content/uploads/'):raise ValueError('Unsupported image origin or path')
 safe_path(p.path)
 base=Path(assets).resolve(strict=True);image=(base/p.path.lstrip('/')).resolve(strict=True)
 if not image.is_relative_to(base) or not image.is_file():raise ValueError('Image must exist inside local asset root')
 return p.path
def link_href(url,origin):
 if url.startswith('/') and not url.startswith('//'):return safe_path(url)
 p=urlsplit(url)
 if p.scheme!='https' or not p.hostname or p.username or p.password or re.search(r'[\\\x00-\x20\x7f]',url):raise ValueError('Unsupported link URL')
 return safe_path((p.path or '/')+('?' + p.query if p.query else '')+('#'+p.fragment if p.fragment else '')) if (p.scheme,p.netloc.lower())==origin else url
def inline(node,origin):
 parts=[]
 for c in node.children:
  if isinstance(c,str):parts.append(c)
  elif c.tag in ('strong','b') and all(isinstance(x,str) for x in c.children):parts.append({'type':'strong','text':text(c)})
  elif c.tag=='a' and all(isinstance(x,str) for x in c.children):parts.append({'type':'link','text':text(c),'href':link_href(c.attrs.get('href',''),origin)})
  else:raise ValueError('Unsupported inline element '+c.tag)
 return parts
def read_capture(path):
 with (gzip.open(path,'rb') if str(path).endswith('.gz') else open(path,'rb')) as f:data=f.read(16*1024*1024+1)
 if len(data)>16*1024*1024:raise ValueError('Capture exceeds 16 MiB')
 return data
def extract(locale,capture,page_path,origin,assets):
 safe_path(page_path);data=read_capture(capture);parser=Parser();parser.feed(data.decode('utf8'))
 bodies=[n for n in walk(parser.root) if klass(n,'elementor-widget-theme-post-content')]
 if len(bodies)!=1:raise ValueError('Expected exactly one article body')
 body=bodies[0];siblings=body.parent
 titles=[n for n in walk(siblings) if n.tag=='h1']; images=[n for n in walk(siblings) if n.tag=='img']
 if len(titles)!=1 or len(images)!=1:raise ValueError('Unexpected hero or title count')
 hero=images[0];image={'type':'image','src':image_path(hero.attrs.get('src',''),origin,assets),'alt':hero.attrs.get('alt',''),'width':int(hero.attrs['width']),'height':int(hero.attrs['height'])}
 blocks=[];warnings=[];unsupported=[]
 for c in body.children:
  if isinstance(c,str):
   if c.strip():unsupported.append({'tag':'#text','text':c[:1000]})
   continue
  if c.tag=='#comment':continue
  try:
   if c.tag=='p':
    parts=inline(c,origin)
    if not ''.join(x if isinstance(x,str) else x['text'] for x in parts).strip():warnings.append('Empty paragraph omitted');continue
    if all(isinstance(x,str) for x in parts):blocks.append({'type':'paragraph','text':''.join(parts)})
    else:
     blocks.append({'type':'paragraph','parts':parts})
     if len(parts)==1 and isinstance(parts[0],dict) and parts[0]['type']=='strong':warnings.append('Bold paragraph kept as paragraph; source does not use semantic heading')
   elif c.tag in ('h2','h3'):
    if any(not isinstance(x,str) for x in c.children):raise ValueError('Unsupported heading markup')
    blocks.append({'type':'heading','level':int(c.tag[1]),'text':text(c)})
   elif c.tag=='ul':
    items=[n for n in c.children if isinstance(n,Node)]
    if any(n.tag!='li' or any(not isinstance(x,str) for x in n.children) for n in items):raise ValueError('Unsupported list markup')
    blocks.append({'type':'list','items':[text(n) for n in items]})
   else:raise ValueError('Unsupported body element '+c.tag)
  except ValueError as exc:unsupported.append({'tag':c.tag,'attributes':c.attrs,'reason':str(exc),'text':text(c)[:4000]})
 content={'title':text(titles[0]),'summary':'','blocks':[image]+blocks}
 return {'locale':locale,'source':{'page_path':page_path,'capture_sha256':hashlib.sha256(data).hexdigest()},'content':content,
  'content_sha256':hashlib.sha256(json.dumps(content,ensure_ascii=False,separators=(',',':')).encode()).hexdigest(),
  'warnings':warnings+['Hero is a body image; original appears before title. Review placement.','Responsive image variants are not represented.','Author, reviewer and SEO description require review.'],'unsupported':unsupported}
def main():
 p=argparse.ArgumentParser();p.add_argument('--en',required=True);p.add_argument('--ar',required=True);p.add_argument('--en-path',required=True);p.add_argument('--ar-path',required=True);p.add_argument('--origin',required=True);p.add_argument('--assets',required=True);p.add_argument('--slug',required=True);p.add_argument('--out',required=True);a=p.parse_args()
 if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',a.slug) or len(a.slug)>150:raise ValueError('Invalid slug')
 origin=origin_value(a.origin)
 result={'format':1,'slug':a.slug,'locales':[extract('en',a.en,a.en_path,origin,a.assets),extract('ar',a.ar,a.ar_path,origin,a.assets)]}
 with open(a.out,'x',encoding='utf8') as f:json.dump(result,f,ensure_ascii=False,indent=2);f.write('\n')
 if any(x['unsupported'] for x in result['locales']):raise ValueError('Unsupported markup; human review required and import forbidden')
 print('Manifest created; drafts require review and cannot be published by this utility.')
if __name__=='__main__':
 try:main()
 except (ValueError,OSError,UnicodeError,RecursionError) as e:print('ERROR:',e,file=sys.stderr);sys.exit(1)
