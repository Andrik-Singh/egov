export type Crop = {
  id: number;
  nameEn: string;
  nameNe: string | null;
  isActive: boolean;
  photos?: string | null;
};

export function CropCard({ crop }: { crop: Crop }) {
  const { nameEn, nameNe, isActive, photos } = crop;

  return (
    <article className="overflow-hidden rounded-lg border border-line bg-white">
      {photos ? (
        <img
          src={`${photos}?tr=w-600,h-450`}
          alt={nameEn}
          loading="lazy"
          className={`aspect-[4/3] w-full object-cover ${isActive ? "" : "grayscale"}`}
        />
      ) : (
        <div className="aspect-[4/3] w-full bg-placeholder" role="img" aria-label={nameEn} />
      )}

      <div className="p-5">
        <h3
          lang={nameNe ? "ne" : "en"}
          className="font-[family-name:var(--font-display)] text-3xl leading-tight"
        >
          {nameNe ?? nameEn}
        </h3>
        {nameNe && <p className="mt-1 text-sm text-muted">{nameEn}</p>}

        <p className="mt-4 flex items-center gap-2 border-t border-line pt-3 text-sm">
          <span
            aria-hidden
            className={`size-2 rounded-full ${
              isActive ? "bg-harvest" : "border border-faint"
            }`}
          />
          {isActive ? "Active" : "Inactive"}
        </p>
      </div>
    </article>
  );
}
