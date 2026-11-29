import type { ImgHTMLAttributes } from 'react';

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  placeholder?: string;
  blurDataURL?: string;
};
export default function Image({
  placeholder,
  blurDataURL,
  style,
  alt,
  ...attributes
}: Props) {
  const preview =
    placeholder === 'blur' && blurDataURL
      ? {
          backgroundImage: `url("${blurDataURL}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }
      : undefined;
  return (
    <img
      alt={alt}
      loading="lazy"
      decoding="async"
      data-blog-image=""
      style={{ color: 'transparent', ...style, ...preview }}
      {...attributes}
    />
  );
}
