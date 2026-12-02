import React from 'react';
import '../lib/article.css';
export const metadata = { robots: {index:false, follow:false} };
export default function Layout({children}) { return React.createElement('html', {lang:'en'}, React.createElement('body',null,children)); }
