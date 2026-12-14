declare module "*.html" {
  const content: string;
  export default content;
}
declare module "*.css" {
  const content: string;
  export default content;
}
declare module "*.txt" {
  const content: string;
  export default content;
}
/** The 3D figure's browser bundle as text (built by src/app/web/figure/bundle.mjs). */
declare module "figure-bundle" {
  const content: string;
  export default content;
}
/** The exercise thumbnails as one browser module, as text (same file). */
declare module "thumbs-bundle" {
  const content: string;
  export default content;
}
