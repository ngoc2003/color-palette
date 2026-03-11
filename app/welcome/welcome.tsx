import { useEffect, useMemo, useState } from "react";

type Scheme = "mono" | "analogous" | "triadic" | "split";
type Tab = "css" | "tailwind" | "json";

type PaletteColor = {
  level: number;
  hex: string;
};

const schemeOptions: { label: string; value: Scheme }[] = [
  { label: "Monochromatic", value: "mono" },
  { label: "Analogous", value: "analogous" },
  { label: "Triadic", value: "triadic" },
  { label: "Split-comp", value: "split" },
];

const tabOptions: { label: string; value: Tab }[] = [
  { label: "CSS Variables", value: "css" },
  { label: "Tailwind Config", value: "tailwind" },
  { label: "JSON Tokens", value: "json" },
];

const avatarBank = [
  { text: "AN", pi: 5 },
  { text: "BT", pi: 3 },
  { text: "CL", pi: 7 },
  { text: "DM", pi: 4 },
  { text: "+3", pi: 8 },
];

const progressConfig = [
  { label: "Design", pct: 92, pi: 5 },
  { label: "Development", pct: 67, pi: 4 },
  { label: "Testing", pct: 45, pi: 3 },
];

function hexToHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
    }
    h /= 6;
  }

  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) =>
    l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return (
    "#" +
    [f(0), f(8), f(4)]
      .map((value) => Math.round(value * 255).toString(16).padStart(2, "0"))
      .join("")
  );
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hex = hslToHex(h, s, l);
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

function contrastColor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.55 ? "#0f172a" : "#ffffff";
}

function generateMono(hex: string): PaletteColor[] {
  const [h, s, l] = hexToHsl(hex);
  const levels = [
    { n: 50, l: 96, s: Math.min(s, 30) },
    { n: 100, l: 92, s: Math.min(s, 40) },
    { n: 200, l: 84, s: Math.min(s, 55) },
    { n: 300, l: 72, s: Math.min(s, 70) },
    { n: 400, l: 58, s },
    { n: 500, l: Math.max(l, 42), s },
    { n: 600, l: Math.max(l - 8, 34), s: Math.min(s + 5, 100) },
    { n: 700, l: Math.max(l - 18, 26), s: Math.min(s + 8, 100) },
    { n: 800, l: Math.max(l - 28, 18), s: Math.min(s + 5, 100) },
    { n: 900, l: Math.max(l - 38, 10), s: Math.min(s, 100) },
  ];
  return levels.map(({ n, l: level, s: sat }) => ({
    level: n,
    hex: hslToHex(h, sat, level),
  }));
}

function generateAnalogous(hex: string): PaletteColor[] {
  return generateMono(hex).map((item, index) => {
    const [ch, cs, cl] = hexToHsl(item.hex);
    return {
      level: item.level,
      hex: hslToHex((ch + index * 1.5) % 360, cs, cl),
    };
  });
}

function generateTriadic(hex: string): PaletteColor[] {
  return generateMono(hex).map((item, index) => {
    const [ch, cs, cl] = hexToHsl(item.hex);
    const shift = index < 4 ? 0 : index < 7 ? 120 : 240;
    return {
      level: item.level,
      hex: hslToHex((ch + shift) % 360, cs, cl),
    };
  });
}

function generateSplit(hex: string): PaletteColor[] {
  return generateMono(hex).map((item, index) => {
    const [ch, cs, cl] = hexToHsl(item.hex);
    const shift = index < 5 ? 0 : 150;
    return {
      level: item.level,
      hex: hslToHex((ch + shift) % 360, cs, cl),
    };
  });
}

function getPalette(hex: string, scheme: Scheme): PaletteColor[] {
  switch (scheme) {
    case "analogous":
      return generateAnalogous(hex);
    case "triadic":
      return generateTriadic(hex);
    case "split":
      return generateSplit(hex);
    default:
      return generateMono(hex);
  }
}

export function Welcome() {
  const [color, setColor] = useState("#0ea5e9");
  const [textInput, setTextInput] = useState(color);
  const [scheme, setScheme] = useState<Scheme>("mono");
  const [activeTab, setActiveTab] = useState<Tab>("css");
  const [toast, setToast] = useState({ message: "", visible: false });

  const palette = useMemo(() => getPalette(color, scheme), [color, scheme]);

  useEffect(() => {
    setTextInput(color);
  }, [color]);

  useEffect(() => {
    const root = document.documentElement;
    palette.forEach(({ level, hex }) => {
      root.style.setProperty(`--p${level}`, hex);
    });
    const primary = palette[5]?.hex ?? color;
    const [r, g, b] = hslToRgb(...hexToHsl(primary));
    root.style.setProperty("--p-shadow", `rgba(${r},${g},${b},0.35)`);
    root.style.setProperty("--p-ring", `rgba(${r},${g},${b},0.2)`);
  }, [color, palette]);

  useEffect(() => {
    if (!toast.visible) return undefined;
    const timer = window.setTimeout(() =>
      setToast((prev) => ({ ...prev, visible: false })),
      2000
    );
    return () => window.clearTimeout(timer);
  }, [toast.visible]);

  const codeBlockText = useMemo(() => {
    if (activeTab === "css") {
      return `:root {\n${palette
        .map(({ level, hex }) => `  --color-primary-${level}: ${hex};`)
        .join("\n")}\n}`;
    }
    if (activeTab === "tailwind") {
      const entries = palette
        .map(({ level, hex }) => `      ${level}: '${hex}',`)
        .join("\n");
      return `// tailwind.config.js\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n        primary: {\n${entries}\n        },\n      },\n    },\n  },\n};`;
    }
    const tokens = palette
      .map(({ level, hex }) => `  "primary.${level}": "${hex}"`)
      .join(",\n");
    return `{\n${tokens}\n}`;
  }, [activeTab, palette]);

  const copyToClipboard = async (text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setToast({ message, visible: true });
    } catch (error) {
      setToast({
        message: "Không thể sao chép vào clipboard",
        visible: true,
      });
      console.error(error);
    }
  };

  const handleHexInput = (value: string) => {
    let formatted = value;
    if (!formatted.startsWith("#")) {
      formatted = `#${formatted}`;
    }
    if (formatted.length > 7) {
      formatted = formatted.slice(0, 7);
    }
    const normalized = formatted.toLowerCase();
    setTextInput(normalized);
    if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
      setColor(normalized);
    }
  };

  const paletteGradients = {
    grad1: `linear-gradient(135deg, ${palette[4]?.hex ?? color}, ${palette[2]?.hex ?? color})`,
    grad2: `linear-gradient(135deg, ${palette[7]?.hex ?? color}, ${palette[5]?.hex ?? color})`,
    grad3: `linear-gradient(135deg, ${palette[9]?.hex ?? color}, ${palette[7]?.hex ?? color})`,
  };

  return (
    <main>
      <div className="container">
        <header>
          <div className="logo">
            Color<span>Studio</span>
          </div>
          <div className="badge">Palette Generator</div>
        </header>

        <div className="picker-section">
          <div className="picker-left">
            <h1>
              Thiết kế với
              <br />
              <em>màu sắc</em> của bạn
            </h1>
            <p>
              Chọn một màu primary — hệ thống sẽ tự động tạo toàn bộ bảng màu theo
              cùng tông và áp dụng ngay vào các component.
            </p>
          </div>
          <div className="picker-card">
            <label>Màu chủ đạo (Primary Color)</label>
            <div className="color-input-row">
              <button
                type="button"
                className="color-swatch-btn"
                style={{ background: color }}
              >
                <input
                  type="color"
                  aria-label="Chọn màu"
                  value={color}
                  onChange={(event) => {
                    const nextValue = event.target.value.toLowerCase();
                    setColor(nextValue);
                    setTextInput(nextValue);
                  }}
                />
              </button>
              <input
                type="text"
                className="hex-input"
                value={textInput}
                maxLength={7}
                placeholder="#000000"
                onChange={(event) => handleHexInput(event.target.value)}
              />
            </div>
            <label>Kiểu bảng màu</label>
            <div className="scheme-pills">
              {schemeOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`pill ${scheme === option.value ? "active" : ""}`}
                  onClick={() => setScheme(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="palette-section">
          <div className="section-title">Bảng màu được tạo tự động</div>
          <div className="palette-strip">
            {palette.map(({ level, hex }) => {
              const textColor = contrastColor(hex);
              return (
                <div
                  key={level}
                  className="swatch"
                  style={{ background: hex }}
                  onClick={() => copyToClipboard(hex, `✓ Đã sao chép ${hex}`)}
                >
                  <div className="copy-tag" style={{ color: textColor }}>
                    COPY
                  </div>
                  <div className="swatch-label" style={{ color: textColor }}>
                    <div className="swatch-number">{level}</div>
                    <div>{hex}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="section-title">Preview Components</div>
        <div className="components-grid">
          <div className="component-card">
            <h3>Buttons</h3>
            <div className="btn-group">
              <button className="btn btn-primary" type="button">
                ✦ Primary Action
              </button>
              <button className="btn btn-secondary" type="button">
                ◇ Secondary
              </button>
              <button className="btn btn-ghost" type="button">
                ◈ Ghost Button
              </button>
              <div style={{ display: "flex", gap: "8px" }}>
                <button className="btn btn-primary btn-sm" type="button">
                  Small
                </button>
                <button className="btn btn-secondary btn-sm" type="button">
                  Outline
                </button>
              </div>
            </div>
          </div>

          <div className="component-card">
            <h3>Alerts</h3>
            <div className="alert alert-primary">
              <span className="alert-icon">◈</span>
              <div>
                <strong>Thông báo hệ thống</strong>
                <br />
                Palette đã được cập nhật thành công.
              </div>
            </div>
            <div className="alert alert-success">
              <span className="alert-icon">✓</span>
              <div>Lưu thành công! Màu đã được áp dụng.</div>
            </div>
            <div className="alert alert-warn">
              <span className="alert-icon">⚠</span>
              <div>Kiểm tra độ tương phản trước khi dùng.</div>
            </div>
          </div>

          <div className="component-card">
            <h3>Badges & Tags</h3>
            <div className="tags-row">
              <span className="tag tag-solid">Primary</span>
              <span className="tag tag-outline">Outline</span>
              <span className="tag tag-soft">Soft</span>
              <span className="tag tag-solid tag-dot">Active</span>
              <span className="tag tag-soft tag-dot">Beta</span>
              <span className="tag tag-outline">v2.0</span>
            </div>
            <div className="tags-row" style={{ marginTop: "4px" }}>
              <span className="tag tag-solid" style={{ background: "var(--p800)", color: "var(--p200)" }}>
                Dark
              </span>
              <span className="tag tag-solid" style={{ background: "var(--p300)", color: "var(--p900)" }}>
                Light
              </span>
              <span className="tag tag-solid" style={{ background: "var(--p500)" }}>
                Mid
              </span>
            </div>
          </div>

          <div className="component-card">
            <h3>Form Inputs</h3>
            <div className="input-group">
              <div>
                <label className="form-label">Email address</label>
                <input className="form-input" type="text" placeholder="hello@email.com" />
              </div>
              <div>
                <label className="form-label">Password</label>
                <input className="form-input success" type="password" defaultValue="mysecretpass" />
              </div>
              <div>
                <label className="form-label">Username</label>
                <input className="form-input error" type="text" defaultValue="taken_name" />
                <div className="input-hint err">Username đã tồn tại</div>
              </div>
            </div>
          </div>

          <div className="component-card">
            <h3>Progress & Stats</h3>
            <div className="progress-list" style={{ marginBottom: "20px" }}>
              {progressConfig.map((item) => {
                const gradient = `linear-gradient(90deg, ${palette[item.pi]?.hex ?? color}, ${palette[Math.max(0, item.pi - 2)]?.hex ?? color})`;
                return (
                  <div className="progress-item" key={item.label}>
                    <label>
                      <span className="progress-label">{item.label}</span>
                      <span className="progress-val">{item.pct}%</span>
                    </label>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${item.pct}%`, background: gradient }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="component-card">
            <h3>Stats & Avatars</h3>
            <div className="stat-grid" style={{ marginBottom: "20px" }}>
              <div className="stat-item">
                <div className="stat-value">2.4k</div>
                <div className="stat-label">Users</div>
                <div className="stat-change">↑ 12%</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">98%</div>
                <div className="stat-label">Uptime</div>
                <div className="stat-change">↑ 0.2%</div>
              </div>
            </div>
            <div className="avatar-stack" id="avatarStack">
              {avatarBank.map(({ text, pi }) => {
                const bg = palette[pi]?.hex ?? color;
                return (
                  <div
                    key={text}
                    className="avatar"
                    style={{ background: bg, color: contrastColor(bg) }}
                  >
                    {text}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="component-card">
            <h3>Toggles & Controls</h3>
            {[
              { title: "Dark mode", hint: "Giao diện tối", checked: true },
              { title: "Notifications", hint: "Nhận thông báo", checked: false },
              { title: "Auto-apply", hint: "Tự áp dụng màu", checked: true },
            ].map((item) => (
              <div className="toggle-row" key={item.title}>
                <div className="toggle-info">
                  {item.title}
                  <small>{item.hint}</small>
                </div>
                <label className="switch">
                  <input type="checkbox" defaultChecked={item.checked} />
                  <span className="switch-track" />
                </label>
              </div>
            ))}
          </div>

          <div className="component-card">
            <h3>Tooltip & Toast</h3>
            <div style={{ marginBottom: "20px", display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "flex-end" }}>
              {[
                { label: "Hover me ✦", detail: "Màu primary hiện tại của bạn!" },
                { label: "Soft ◈", detail: "Shade 900 - rất tối" },
              ].map((tooltip, index) => (
                <div className="tooltip-demo" key={tooltip.label}>
                  <div
                    className="tooltip-trigger"
                    style={
                      index === 1
                        ? { background: "var(--p900)", color: "var(--p300)" }
                        : undefined
                    }
                  >
                    {tooltip.label}
                  </div>
                  <div className="tooltip-box">{tooltip.detail}</div>
                </div>
              ))}
            </div>
            <div className="toast">
              <div className="toast-icon">✦</div>
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.83rem" }}>Palette đã cập nhật</div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "2px" }}>
                  10 màu mới được tạo thành công
                </div>
              </div>
              <button
                className="toast-close"
                type="button"
                onClick={() => setToast((prev) => ({ ...prev, visible: false }))}
              >
                ✕
              </button>
            </div>
          </div>

          <div className="component-card">
            <h3>Gradients</h3>
            <div id="gradientPrev" style={{ borderRadius: "12px", overflow: "hidden", display: "flex", flexDirection: "column", gap: "8px" }}>
              <div id="grad1" style={{ height: "50px", borderRadius: "8px", transition: "background 0.4s", background: paletteGradients.grad1 }} />
              <div id="grad2" style={{ height: "50px", borderRadius: "8px", transition: "background 0.4s", background: paletteGradients.grad2 }} />
              <div id="grad3" style={{ height: "50px", borderRadius: "8px", transition: "background 0.4s", background: paletteGradients.grad3 }} />
            </div>
          </div>
        </div>

        <div className="export-section">
          <div className="section-title">Xuất mã nguồn</div>
          <div className="export-tabs">
            {tabOptions.map((tab) => (
              <button
                key={tab.value}
                type="button"
                className={`export-tab ${activeTab === tab.value ? "active" : ""}`}
                onClick={() => setActiveTab(tab.value)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="code-block" id="codeBlock">
            {codeBlockText}
          </div>
          <button
            className="btn btn-primary"
            style={{ marginTop: "16px" }}
            type="button"
            onClick={() => copyToClipboard(codeBlockText, "✓ Code đã được sao chép!")}
          >
            ⎘ Copy to Clipboard
          </button>
        </div>
      </div>
      <div className={`copied-toast${toast.visible ? " show" : ""}`}>
        {toast.message || "✓ Đã sao chép!"}
      </div>
    </main>
  );
}