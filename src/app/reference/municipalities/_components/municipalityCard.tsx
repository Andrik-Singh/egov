export type Municipality = {
  id: number;
  districtId: number;
  nameEn: string;
  nameNe: string | null;
  type: string | null;
};

export function MunicipalityCard({ municipality }: { municipality: Municipality }) {
  const { nameEn, nameNe, type } = municipality;

  return (
    <article className="flex min-h-40 flex-col justify-between rounded-lg border border-[#DDE1E8] border-l-4 border-l-[#E3AE1B] bg-white px-5 pt-5">
      <div>
        <h3
          lang={nameNe ? "ne" : "en"}
          className="font-[family-name:var(--font-display)] text-3xl leading-tight"
        >
          {nameNe ?? nameEn}
        </h3>
        {nameNe && <p className="mt-1 text-sm text-[#5B6478]">{nameEn}</p>}
      </div>

      {type && (
        <p className="mt-6 border-t border-[#DDE1E8] py-3 text-sm text-[#5B6478]">
          {type}
        </p>
      )}
    </article>
  );
}
