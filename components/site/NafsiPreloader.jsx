export default function NafsiPreloader({ p }) {
  return (
    <div id={"nafsi-preloader"} aria-hidden={"true"}>
      {" "}
      <div className={"nafsi-preloader-inner"}>
        {" "}
        <picture>
          <source type={"image/avif"} srcSet={"/wp-content/uploads/2026/09/FAVICON-NAFSI-NEW.png.avif"} />
          <source type={"image/webp"} srcSet={"/wp-content/uploads/2026/09/FAVICON-NAFSI-NEW.png.webp"} />
          <img src={new String("/wp-content/uploads/2026/09/FAVICON-NAFSI-NEW.png")} alt={"Nafsi"} className={"nafsi-preloader-logo"} />
        </picture>
        {" "}
      </div>
      {" "}
    </div>
  );
}
