import Image from 'next/image';

export default function Brand({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex flex-col">
      <span className="inline-flex items-center gap-2.5">
        <span
          className={`inline-flex items-center justify-center rounded-full shrink-0 ${
            light ? 'bg-page p-0.5' : ''
          }`}
        >
          <Image
            src="/images/ishara-emblem.png"
            alt=""
            width={36}
            height={36}
            className="w-8 h-8 sm:w-9 sm:h-9 object-contain"
          />
        </span>
        <Image
          src={light ? '/images/ishara-wordmark-light.png' : '/images/ishara-wordmark.png'}
          alt="ISHARA"
          width={140}
          height={34}
          className="h-7 sm:h-8 w-auto object-contain"
        />
      </span>
      <span
        className={`text-[9px] tracking-[0.23em] uppercase mt-2 ${
          light ? 'text-inverse-muted' : 'text-muted'
        }`}
      >
        AN EXPRESSION OF YOU
      </span>
    </span>
  );
}
