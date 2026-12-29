/** Scales a photo down in the browser, so phone pictures fit the upload limit. */
export async function shrink(file: File) {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const encode = (type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.85));
  // Browsers that can't write WebP hand back a PNG, which can be much larger.
  const webp = await encode("image/webp");
  return webp?.type === "image/webp" ? webp : (await encode("image/jpeg"))!;
}
