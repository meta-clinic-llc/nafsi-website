export default function SkipLink({ p }) {
  return (
    <a className={"skip-link screen-reader-text"} href={"#content"}>
      {"\n\t\tSkip to content"}
    </a>
  );
}
