import { BookOpen, CheckCircle2, CircleX, Clock3, Monitor, Moon, Sun, Wrench } from "lucide-react";
import { StripeArt } from "../../../shared/components/StripeArt";
import { t } from "../../../shared/i18n/en";
import { modes } from "../../../shared/theme/preference";
import { setTheme, useTheme } from "../../../shared/theme/theme";
import "./foundation.css";
const icons = { system: Monitor, light: Sun, dark: Moon };
const colours = [
  ["navy", "navy-900"],
  ["slate", "slate-300"],
  ["surface", "surface"],
  ["ink", "ink"],
] as const;
const statuses = [
  ["available", "success", CheckCircle2],
  ["pending", "info", Clock3],
  ["maintenance", "warning", Wrench],
  ["rejected", "danger", CircleX],
] as const;
export default function FoundationPage() {
  const mode = useTheme();
  return (
    <div className="foundation">
      <header>
        <div className="foundation-bar">
          <span className="wordmark">
            <BookOpen />
            {t("brand")}
          </span>
          <span className="guide">{t("guide")}</span>
          <div className="mode-picker" role="group" aria-label={t("appearance")}>
            {modes.map((m) => {
              const Icon = icons[m];
              return (
                <button
                  key={m}
                  aria-label={t(m)}
                  aria-pressed={mode === m}
                  onClick={() => setTheme(m)}
                >
                  <Icon />
                  <span>{t(m)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>
      <main>
        <div className="intro">
          <div>
            <h1>{t("heading")}</h1>
            <p>{t("intro")}</p>
          </div>
          <StripeArt className="cover" />
        </div>
        <section>
          <h2>{t("palette")}</h2>
          <div className="swatches">
            {colours.map(([name, token]) => (
              <div className="swatch" key={token}>
                <div style={{ background: `var(--${token})` }} />
                <strong>{t(name)}</strong>
                <code>{token}</code>
              </div>
            ))}
          </div>
        </section>
        <div className="specimens">
          <section>
            <h2>{t("type")}</h2>
            <div className="panel">
              <small>{t("display")} · DM Serif Display</small>
              <p className="sample">{t("displaySample")}</p>
              <hr />
              <small>{t("body")} · DM Sans</small>
              <p>{t("bodySample")}</p>
            </div>
          </section>
          <section>
            <h2>{t("status")}</h2>
            <div className="panel status-list">
              {statuses.map(([label, tone, Icon]) => (
                <div key={label}>
                  <span
                    className="status-chip"
                    style={{
                      background: `var(--${tone}-bg)`,
                      color: `var(--${tone}-text,var(--${tone}))`,
                    }}
                  >
                    <Icon />
                    {t(label)}
                  </span>
                  <code>{tone}</code>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
