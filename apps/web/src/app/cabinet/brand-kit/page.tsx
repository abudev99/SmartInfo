'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Upload, Plus, Check, Palette, Type, Image as ImageIcon, Sparkles } from 'lucide-react';
import { useScript } from '@/components/script-provider';
import { TemplateRenderer, DocumentType } from '@smartinfo/template-engine';

export default function BrandKitPage() {
  const { t } = useScript();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
    setTimeout(() => setNotice(null), 4000);
  };

  const [logoUrl, setLogoUrl] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#2563EB');
  const [secondaryColor, setSecondaryColor] = useState('#0F172A');
  const [accentColor, setAccentColor] = useState('#10B981');
  const [textDark, setTextDark] = useState('#1E293B');
  const [textLight, setTextLight] = useState('#F8FAFC');
  const [fontFamily, setFontFamily] = useState('Inter');

  const [previewDoc, setPreviewDoc] = useState<DocumentType | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function load() {
      try {
        const [bkRes, tplRes] = await Promise.all([
          fetch('/api/brand-kit'),
          fetch('/api/templates')
        ]);
        const bkData = await bkRes.json();
        const tplData = await tplRes.json();

        if (bkData.ok && bkData.data?.id) {
          const kit = bkData.data;
          if (kit.logoUrl) setLogoUrl(kit.logoUrl);
          if (kit.primaryColor) setPrimaryColor(kit.primaryColor);
          if (kit.secondaryColor) setSecondaryColor(kit.secondaryColor);
          if (kit.accentColor) setAccentColor(kit.accentColor);
          if (kit.textDark) setTextDark(kit.textDark);
          if (kit.textLight) setTextLight(kit.textLight);
          if (kit.fontFamily) setFontFamily(kit.fontFamily);
        }

        if (tplData.ok && tplData.data.length > 0) {
          // get a free template for preview
          const freeTpl = tplData.data.find((t: any) => t.isFree && t.content);
          if (freeTpl) {
            setPreviewDoc(freeTpl.content);
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/brand-kit', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          logoUrl, primaryColor, secondaryColor, accentColor, textDark, textLight, fontFamily
        })
      });
      const data = await res.json();
      if (!data.ok) throw new Error('Xatolik');
      showNotice('success', t("Saqlandi!", "Сақланди!"));
    } catch (e) {
      showNotice('error', t("Xatolik yuz berdi", "Хатолик юз берди"));
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Base64 encoding since no S3 configured
    const reader = new FileReader();
    reader.onload = (event) => {
      setLogoUrl(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  if (loading) {
    return <div className="p-8 text-center text-content-muted">{t("Yuklanmoqda...", "Юкланмоқда...")}</div>;
  }

  // Create document copy with new palette
  const getRenderDoc = (): DocumentType | null => {
    if (!previewDoc) return null;
    const doc = JSON.parse(JSON.stringify(previewDoc)) as DocumentType;
    if (doc.type !== 'html') {
      doc.palette = {
        primary: primaryColor,
        secondary: secondaryColor,
        accent: accentColor,
        text_dark: textDark,
        text_light: textLight
      };
    }
    // inject logo if there's a block named 'logo' (optional, but good for completeness)
    return doc;
  };

  const renderDoc = getRenderDoc();

  return (
    <div className="flex flex-col lg:flex-row gap-8 w-full h-full min-h-[600px] animate-in fade-in duration-300">
      <div className="flex flex-col gap-6 w-full lg:w-[340px] shrink-0">
        <div>
          <h1 className="text-2xl font-black text-content tracking-tight mb-1">
            {t("Brend-Kit", "Бренд-Кит")}
          </h1>
          <p className="text-xs text-content-muted">
            {t("Tashkilotingizning rasmiy logotip va korporativ ranglarini sozlang.", "Ташкилотигизнинг расмий логотип ва корпоратив рангларини созланг.")}
          </p>
        </div>

        <div className="flex flex-col gap-5 p-6 border border-border rounded-3xl bg-panel shadow-sm">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-content-muted uppercase tracking-wider">
                {t("Rasmiy Logotip", "Расмий Логотип")}
              </label>
            </div>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="relative flex flex-col items-center justify-center h-[120px] border-2 border-dashed border-border hover:border-brand-600 bg-surface rounded-2xl outline-none transition-all group overflow-hidden"
            >
              {logoUrl ? (
                 <img src={logoUrl} alt="Logo" className="max-h-full max-w-full object-contain" />
              ) : (
                <>
                  <Upload className="w-6 h-6 text-content-subtle group-hover:text-brand-600 mb-2 transition-colors" />
                  <span className="text-xs font-bold text-content mb-1">
                    {t("Logotip yuklang", "Логотип юкланг")}
                  </span>
                </>
              )}
            </button>
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleLogoUpload} />
          </div>

          <div className="w-full h-px bg-border" />

          <div className="flex flex-col gap-3">
            <label className="text-xs font-bold text-content-muted uppercase tracking-wider flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-brand-600" />
              {t("Korporativ Ranglar", "Корпоратив Ранглар")}
            </label>

            <div className="grid grid-cols-1 gap-2">
              {[
                { label: 'Primary', val: primaryColor, set: setPrimaryColor },
                { label: 'Secondary', val: secondaryColor, set: setSecondaryColor },
                { label: 'Accent', val: accentColor, set: setAccentColor },
                { label: 'Text Dark', val: textDark, set: setTextDark },
                { label: 'Text Light', val: textLight, set: setTextLight },
              ].map((c, i) => (
                <div key={i} className="flex items-center gap-2.5 p-2 border border-border bg-surface rounded-xl">
                  <input type="color" value={c.val} onChange={(e) => c.set(e.target.value)} className="w-7 h-7 rounded-lg border-none outline-none cursor-pointer p-0" />
                  <span className="text-xs font-bold text-content flex-1">{c.label}</span>
                  <span className="text-[10px] font-mono text-content-subtle uppercase">{c.val}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="w-full h-px bg-border" />

          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-content-muted uppercase tracking-wider flex items-center gap-1.5">
              <Type className="w-4 h-4 text-brand-600" />
              {t("Rasmiy Shriftlar", "Расмий Шрифтлар")}
            </label>
            <select
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value)}
              className="h-10 px-3 bg-surface border border-border rounded-xl text-xs font-bold text-content outline-none focus:border-brand-600"
            >
              <option value="Inter">Inter (Rasmiy Korporativ)</option>
              <option value="IBM Plex Sans">IBM Plex Sans (Davlat Standarti)</option>
              <option value="Outfit">Outfit (Zamonaviy Web)</option>
            </select>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="h-[44px] w-full mt-2 bg-gradient-to-r from-brand-600 to-indigo-600 text-white font-bold text-xs rounded-2xl shadow-md flex items-center justify-center gap-2"
          >
            <Check size={16} /> {saving ? t("Saqlanmoqda...", "Сақланмоқда...") : t("Saqlash", "Сақлаш")}
          </button>

          {notice && (
            <p className={`text-xs font-bold rounded-xl px-3 py-2 border ${
              notice.type === 'success'
                ? 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20'
                : 'text-rose-600 bg-rose-500/10 border-rose-500/20'
            }`}>
              {notice.message}
            </p>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-[500px] bg-surface border border-border p-8 rounded-3xl flex items-center justify-center relative overflow-hidden shadow-2xl">
        <div className="absolute top-6 left-6 font-bold text-xs text-content-subtle uppercase flex items-center gap-2 bg-panel px-3 py-1.5 border border-border rounded-xl shadow-sm z-10">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          {t("Jonli Brend-Kit Preview", "Жонли Бренд-Кит Preview")}
        </div>

        <div style={{ transform: 'scale(0.5)', transformOrigin: 'center top' }}>
          {renderDoc ? (
            <div className="shadow-2xl rounded-sm overflow-hidden bg-white">
              <TemplateRenderer document={renderDoc} mode="preview" />
            </div>
          ) : (
             <div className="text-content-muted">{t("Shablon topilmadi", "Шаблон топилмади")}</div>
          )}
        </div>
      </div>
    </div>
  );
}
