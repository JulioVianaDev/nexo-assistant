import { Dot, NexoMark } from "@/components/assist/nexo-brand";
import { useTranslation } from "@/contexts/TranslationsContext";

const STATS = [
    { value: "8 s", label: "assist.login.statResponse" },
    { value: "72%", label: "assist.login.statResolved" },
    { value: "6", label: "assist.login.statOnline" },
];

/** Left half of the login screen: what the assistant does. */
export function LoginShowcase() {
    const { t } = useTranslation();
    return (
        <aside className="hidden w-[55.5%] shrink-0 flex-col justify-between gap-8 overflow-hidden bg-nx-ink px-16 pt-10 pb-12 text-white lg:flex">
            <div className="flex items-center gap-2.5 text-[17px] font-bold tracking-[-0.2px]">
                <NexoMark className="h-5" />
                Nexo Assist
            </div>
            <div className="flex flex-col gap-9">
                <div className="flex flex-col gap-[18px]">
                    <p className="text-[13.5px] font-medium text-white/55">
                        {t("assist.login.eyebrow")}
                    </p>
                    <h2 className="nx-display text-[54px] font-normal leading-[1.04] tracking-[-1.2px]">
                        {t("assist.login.headline")}
                    </h2>
                    <p className="max-w-[520px] text-[16px] leading-[1.55] text-white/65">
                        {t("assist.login.body")}
                    </p>
                </div>
                <div
                    aria-hidden="true"
                    className="ml-auto flex w-full max-w-[500px] flex-col gap-2.5 rounded-2xl border border-white/8 bg-white/4 p-[18px] text-[13.5px]"
                >
                    <p className="self-end rounded-xl rounded-br bg-nx-paper px-3.5 py-[9px] text-nx-ink">
                        {t("assist.login.previewUser")}
                    </p>
                    <p className="flex flex-wrap gap-1.5 text-[12.5px] text-white/45">
                        <span className="font-semibold text-white/80">
                            Nexo Assist
                        </span>
                        {t("assist.login.previewSteps")}
                    </p>
                    <p className="max-w-[380px] rounded-xl rounded-tl bg-white/8 px-3.5 py-2.5 leading-normal">
                        {t("assist.login.previewAgent")}
                    </p>
                    <p className="flex w-fit items-center gap-2 rounded-xl bg-nx-paper px-3 py-[7px] text-[12.5px] text-nx-ink-3">
                        <Dot className="bg-nx-warning" />
                        <span className="font-semibold text-nx-ink">
                            INC-20517
                        </span>
                        {t("assist.login.previewTicket")}
                    </p>
                </div>
            </div>
            <dl className="grid grid-cols-3 border-t border-white/10 pt-6">
                {STATS.map(({ value, label }) => (
                    <div key={label} className="flex flex-col gap-1.5">
                        <dt className="order-2 text-[13.5px] text-white/55">
                            {t(label)}
                        </dt>
                        <dd className="nx-display text-[34px] leading-none tracking-[-0.6px]">
                            {value}
                        </dd>
                    </div>
                ))}
            </dl>
        </aside>
    );
}
