import { keep } from "../core/keep.mjs";

export default function CommentReply({ p }) {
  return (
    <script async data-wp-strategy={"async"} fetchpriority={"low"} id={"comment-reply-js"} src={"/wp-includes/js/comment-reply.min.js?ver=204c4993a9e2"} onLoad={keep} />
  );
}
