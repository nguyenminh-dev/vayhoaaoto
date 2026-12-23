interface ImageAsset { src: string; srcset: string; width: number; height: number }
const files = import.meta.glob('./generated/image-assets.json',{eager: true,import:'default'});
const assets = (files['./generated/image-assets.json'] || {}) as Record<string,ImageAsset>;
export function imageAttrs(src: string | undefined, width = 480, height = 640) {
  if (!src) return {src:'/images/no-product-image.svg',width,height};
  return assets[src] || {src, width, height};
}
