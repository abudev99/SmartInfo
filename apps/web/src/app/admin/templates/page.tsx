"use client";

import React, { useEffect, useState } from 'react';
import { Layers, Plus, FileText, Check, Tag, Trash2, X, DollarSign } from 'lucide-react';
import { useScript } from '@/components/script-provider';
import { Template } from '@smartinfo/db';

export default function AdminTemplatesPage() {
  const { t, script } = useScript();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [deleteSlug, setDeleteSlug] = useState<string | null>(null);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
    setTimeout(() => setNotice(null), 4000);
  };

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [titleCyrl, setTitleCyrl] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('Hisobotlar');
  const [description, setDescription] = useState('');
  const [descriptionCyrl, setDescriptionCyrl] = useState('');
  const [price, setPrice] = useState('150000');
  const [isFree, setIsFree] = useState(false);

  // File Upload State
  const [contentHtml, setContentHtml] = useState<any>(null);
  const [sizeClass, setSizeClass] = useState<'A4' | 'A3' | 'SLIDE_16_9' | 'POSTER_A0' | 'POSTER_CUSTOM'>('A4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');

  const SIZE_CLASS_OPTIONS: { value: typeof sizeClass; label: string }[] = [
    { value: 'A4', label: 'A4 (Hisobot / Hujjat)' },
    { value: 'A3', label: 'A3 (Katta chop etish)' },
    { value: 'SLIDE_16_9', label: "16:9 (Taqdimot / Slayd)" },
    { value: 'POSTER_A0', label: 'A0 (Katta Poster)' },
    { value: 'POSTER_CUSTOM', label: "Maxsus o'lcham (Poster)" },
  ];

  // Display label shown on template cards (e.g. "A4 • Portrait") — derived
  // from the same size/orientation choice so it never drifts out of sync
  // with the dimensions the document actually renders at.
  const SIZE_CLASS_SHORT_LABEL: Record<typeof sizeClass, string> = {
    A4: 'A4',
    A3: 'A3',
    SLIDE_16_9: '16:9',
    POSTER_A0: 'A0 Poster',
    POSTER_CUSTOM: 'Maxsus Poster',
  };

  const aiPromptText = `Sen chiroyli va sifatli hujjat (masalan, CV, Hisobot, Invoys) dizaynini yaratuvchi AI san.
Quyidagi qoidalarga qat'iy amal qilgan holda to'liq va tayyor HTML kod yozib berishing kerak:
1. CSS ni <style> tegida yoz. HTML va CSS bitta HTML fayl ichida bo'lsin.
2. Sahifa A4 formatida (yoki kerakli o'lchamda) juda chiroyli ko'rinishi kerak.
3. Foydalanuvchi tahrirlashi kerak bo'lgan barcha matnlar (ism, sana, raqamlar, sarlavhalar) uchun data-editable="text" attributini qo'shib ket! (masalan: <h1 data-editable="text">Sarlavha</h1>).
4. Dizaynda logotip, rasm yoki surat joylashadigan har bir <img> tegiga data-editable="image" attributini qo'shib ket, va src sifatida vaqtinchalik https://placehold.co/ manzilidagi placeholder rasmdan foydalan (masalan: <img data-editable="image" src="https://placehold.co/300x200" alt="Logotip" />). Foydalanuvchi bu rasmga bosib, o'zining rasmini yuklab almashtira oladi.
5. Barcha asosiy ranglarni <style> ichida CSS o'zgaruvchilari (custom properties) sifatida :root bloki ichida e'lon qil va butun dizaynda shu o'zgaruvchilardan foydalan, qattiq (hardcoded) rang kodlarini to'g'ridan-to'g'ri elementlarga yozma. Aynan shu 4 ta nomdan foydalan:
   :root {
     --primary-color: #0A7FBF;
     --secondary-color: #14181D;
     --accent-color: #0E7C4A;
     --text-color: #111111;
   }
   Masalan: h1 { color: var(--primary-color); } Bu orqali foydalanuvchi tahrirlovchida (editor) butun hujjat ranglarini bitta joydan o'zgartira oladi.
6. Hech qanday izoh (markdown) yozma, faqat HTML qaytar!`;

  const copyAiPrompt = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(aiPromptText)
        .then(() => showNotice('success', t("AI uchun yo'riqnoma nusxalandi!", "AI учун йўриқнома нусхаланди!")))
        .catch(() => showNotice('error', t("Xatolik yuz berdi.", "Хатолик юз берди.")));
    } else {
      const textArea = document.createElement("textarea");
      textArea.value = aiPromptText;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        showNotice('success', t("AI uchun yo'riqnoma nusxalandi!", "AI учун йўриқнома нусхаланди!"));
      } catch (err) {
        showNotice('error', t("Xatolik yuz berdi. Matnni o'zingiz belgilab nusxalang.", "Хатолик юз берди. Матнни ўзингиз белгилаб нусхаланг."));
      }
      textArea.remove();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const htmlString = event.target?.result as string;
        // An admin typically uploads a full document (<!doctype>, <html>,
        // <head> with a <title> and <style>, <body>...). HtmlTemplateRenderer
        // wraps whatever's stored here inside a NEW <body> of its own preview
        // document, so storing the raw file verbatim would nest that <title>
        // (and the rest of <head>) inside the visible body — the server-side
        // sanitizer then strips the now-stray <title> tag but keeps its text
        // content, which renders on the page as ordinary text. Parsing the
        // upload and keeping only the real body content (plus any <style>
        // blocks, which DOMParser hoists into a synthetic <head> even for a
        // bare fragment) avoids ever storing that shell in the first place.
        const parsed = new DOMParser().parseFromString(htmlString, 'text/html');
        const headStyles = Array.from(parsed.head.querySelectorAll('style')).map((el) => el.textContent || '').join('\n');
        // sizeClass/orientation are attached at submit time from the
        // pickers below, so changing them after upload doesn't require
        // re-uploading the file.
        const htmlDoc = {
          type: 'html',
          html: parsed.body.innerHTML,
          css: headStyles
        };
        setContentHtml(htmlDoc);
        showNotice('success', t("HTML dizayn muvaffaqiyatli yuklandi!", "HTML дизайн муваффақиятли юкланди!"));
      } catch (err) {
        showNotice('error', t("Xatolik yuz berdi!", "Хатолик юз берди!"));
      }
    };
    reader.readAsText(file);
  };

  const loadTemplates = () => {
    fetch('/api/admin/templates')
      .then(res => res.json())
      .then(res => {
        if (res.ok) {
          setTemplates(res.data);
          setError(null);
        } else {
          setError(res.error?.message || t("Shablonlarni yuklashda xatolik", "Шаблонларни юклашда хатолик"));
        }
      })
      .catch(() => setError(t('Tarmoq xatoligi', 'Тармоқ хатолиги')));
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const toggleFree = async (tpl: Template) => {
    const nextIsFree = !tpl.isFree;
    const res = await fetch('/api/admin/templates', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: tpl.slug, isFree: nextIsFree, price: nextIsFree ? 0 : 150000 })
    });
    if (res.ok) loadTemplates();
  };

  const deleteTemplate = async (templateSlug: string) => {
    const res = await fetch(`/api/admin/templates?slug=${templateSlug}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      setDeleteSlug(null);
      loadTemplates();
    }
  };

  const handleAddTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const finalContent = contentHtml ? { ...contentHtml, sizeClass, orientation } : null;
    const orientationLabel = orientation === 'landscape' ? 'Landscape' : 'Portrait';
    try {
      const res = await fetch('/api/admin/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          titleCyrl: titleCyrl || title,
          slug: slug || title.toLowerCase().replace(/\s+/g, '-'),
          category,
          description,
          descriptionCyrl: descriptionCyrl || description,
          price: Number(price),
          isFree,
          format: `${SIZE_CLASS_SHORT_LABEL[sizeClass]} • ${orientationLabel}`,
          content: finalContent
        })
      });
      const data = await res.json();
      if (data.ok) {
        setShowModal(false);
        setTitle('');
        setTitleCyrl('');
        setSlug('');
        setDescription('');
        setDescriptionCyrl('');
        setContentHtml(null);
        setSizeClass('A4');
        setOrientation('portrait');
        loadTemplates();
      } else {
        setFormError(data.error?.message || t("Xatolik", "Хатолик"));
      }
    } catch {
      setFormError(t('Tarmoq xatoligi', 'Тармоқ хатолиги'));
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-content tracking-tight">
            {t("Qoliplar Boshqaruvi", "Қолиплар Бошқаруви")}
          </h1>
          <p className="text-xs text-content-muted mt-1">
            {t("Platformada sotuvda va foydalanishda bo'lgan tayyor HTML shablonlar.", "Платформада сотувда ва фойдаланишда бўлган тайёр HTML шаблонлар.")}
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-purple-600/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{t("Yangi Shablon Qo'shish", "Янги Шаблон Қўшиш")}</span>
        </button>
      </div>

      {error && (
        <p className="text-xs font-bold text-rose-600 bg-rose-500/10 border border-rose-500/20 rounded-2xl px-4 py-3">
          {error}
        </p>
      )}

      {notice && (
        <p className={`text-xs font-bold rounded-2xl px-4 py-3 border ${
          notice.type === 'success'
            ? 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20'
            : 'text-rose-600 bg-rose-500/10 border-rose-500/20'
        }`}>
          {notice.message}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {templates.map(tpl => (
          <div key={tpl.slug} className="bg-panel border border-border rounded-3xl p-6 flex flex-col justify-between space-y-4 shadow-sm group">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-purple-600 flex items-center justify-center font-bold">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-content text-base">
                    {script === 'cyrl' ? tpl.titleCyrl : tpl.title}
                  </h3>
                  <span className="text-[11px] font-bold text-purple-600 uppercase tracking-wider">
                    {script === 'cyrl' ? tpl.categoryCyrl : tpl.category}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleFree(tpl)}
                  className={`text-[10px] font-bold px-3 py-1 rounded-full border transition-all ${tpl.isFree ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-brand-600/10 text-brand-600 border-brand-600/20'}`}
                >
                  {tpl.isFree ? t("BEPUL", "БЕПУЛ") : `${tpl.price.toLocaleString()} UZS`}
                </button>

                <button
                  onClick={() => setDeleteSlug(tpl.slug)}
                  className="p-1.5 rounded-xl bg-surface border border-border text-content-subtle hover:text-rose-600 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <p className="text-xs text-content-muted leading-relaxed">
              {script === 'cyrl' ? tpl.descriptionCyrl : tpl.description}
            </p>

            <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-content-subtle font-mono">
              <span>Format: HTML/PDF</span>
              <span>{tpl.downloadsCount} ta yuklangan</span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-panel border border-border rounded-3xl p-6 w-full max-w-2xl shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200 my-8">
            <div className="flex justify-between items-center border-b border-border pb-3">
              <h3 className="font-bold text-content text-base">{t("Yangi Shablon Yaratish", "Янги Шаблон Яратиш")}</h3>
              <button onClick={() => setShowModal(false)} className="p-1 text-content-subtle hover:text-content">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddTemplate} className="space-y-4 text-xs flex flex-col md:flex-row gap-6">

              {/* Chap qism: Ma'lumotlar */}
              <div className="flex-1 space-y-3">
                {formError && (
                  <p className="text-rose-600 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2 font-bold">
                    {formError}
                  </p>
                )}
                <div>
                  <label className="font-bold text-content-muted block mb-1">{t("Shablon Nomi", "Шаблон Номи")}</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                    }}
                    placeholder="Yangi Vazirlik Hisoboti"
                    required
                    className="w-full p-2.5 rounded-xl border border-border bg-surface text-content font-bold outline-none focus:border-purple-600"
                  />
                </div>

                <div>
                  <label className="font-bold text-content-muted block mb-1">{t("Nomi (Кирилл)", "Номи (Кирилл)")}</label>
                  <input
                    type="text"
                    value={titleCyrl}
                    onChange={(e) => setTitleCyrl(e.target.value)}
                    placeholder="Янги Вазирлик Ҳисоботи"
                    className="w-full p-2.5 rounded-xl border border-border bg-surface text-content font-bold outline-none focus:border-purple-600"
                  />
                </div>

                <div>
                  <label className="font-bold text-content-muted block mb-1">{t("Toifa (Category)", "Тоифа (Category)")}</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-border bg-surface text-content font-bold outline-none focus:border-purple-600"
                  >
                    <option value="Hisobotlar">Hisobotlar</option>
                    <option value="Taqdimotlar">Taqdimotlar</option>
                    <option value="Posterlar">Posterlar</option>
                    <option value="Infografika">Infografika</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-content-muted block mb-1">{t("Tavsif", "Тавсиф")}</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Tavsif..."
                    className="w-full p-2.5 rounded-xl border border-border bg-surface text-content font-bold outline-none focus:border-purple-600 resize-none h-16"
                  />
                </div>

                <div>
                  <label className="font-bold text-content-muted block mb-1">{t("Narx (UZS)", "Нарх (UZS)")}</label>
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    disabled={isFree}
                    className="w-full p-2.5 rounded-xl border border-border bg-surface text-content font-mono font-bold outline-none focus:border-purple-600 disabled:opacity-50"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="isFree"
                    checked={isFree}
                    onChange={(e) => {
                      setIsFree(e.target.checked);
                      if (e.target.checked) setPrice("0");
                    }}
                    className="accent-purple-600"
                  />
                  <label htmlFor="isFree" className="font-bold text-content text-xs cursor-pointer">
                    {t("Ushbu shablon BEPUL bo'lsin", "Ушбу шаблон БЕПУЛ бўлсин")}
                  </label>
                </div>
              </div>

              {/* O'ng qism: Content & AI */}
              <div className="flex-1 space-y-4 border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-6 flex flex-col">
                <div>
                  <h4 className="font-bold text-content mb-2">{t("Shablon Dizayni (HTML)", "Шаблон Дизайни (HTML)")}</h4>
                  <div className="p-4 rounded-xl border border-dashed border-purple-600/50 bg-purple-600/5 relative hover:bg-purple-600/10 transition-colors">
                    <input
                      type="file"
                      accept=".html"
                      onChange={handleFileUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="text-center space-y-1">
                      <FileText className="w-6 h-6 text-purple-600 mx-auto" />
                      <p className="font-bold text-purple-600">
                        {contentHtml ? t("HTML yuklandi (O'zgartirish)", "HTML юкланди (Ўзгартириш)") : t("HTML faylni yuklash", "HTML файлни юклаш")}
                      </p>
                      <p className="text-[10px] text-content-muted">
                        {t("AI orqali yaratilgan .html faylni tanlang", "AI орқали яратилган .html файлни танланг")}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-content-muted block mb-1">{t("Yo'nalish", "Йўналиш")}</label>
                    <div className="flex rounded-xl border border-border bg-surface p-1 gap-1">
                      <button
                        type="button"
                        onClick={() => setOrientation('portrait')}
                        className={`flex-1 py-1.5 rounded-lg font-bold transition-colors ${orientation === 'portrait' ? 'bg-purple-600 text-white' : 'text-content-muted hover:text-content'}`}
                      >
                        {t('Portret', 'Портрет')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setOrientation('landscape')}
                        className={`flex-1 py-1.5 rounded-lg font-bold transition-colors ${orientation === 'landscape' ? 'bg-purple-600 text-white' : 'text-content-muted hover:text-content'}`}
                      >
                        {t('Albom', 'Альбом')}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-content-muted block mb-1">{t("O'lcham (Format)", "Ўлчам (Format)")}</label>
                    <select
                      value={sizeClass}
                      onChange={(e) => setSizeClass(e.target.value as typeof sizeClass)}
                      className="w-full p-2.5 rounded-xl border border-border bg-surface text-content font-bold outline-none focus:border-purple-600"
                    >
                      {SIZE_CLASS_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex-1 bg-surface border border-border rounded-xl p-3 flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-content">{t("AI uchun Yo'riqnoma", "AI учун Йўриқнома")}</span>
                    <button
                      type="button"
                      onClick={copyAiPrompt}
                      className="text-[10px] bg-purple-600 text-white px-2 py-1 rounded-md font-bold"
                    >
                      {t("Nusxalash", "Нусхалаш")}
                    </button>
                  </div>
                  <p className="text-[10px] text-content-muted leading-relaxed mb-2">
                    {t("Ushbu yo'riqnomani nusxalab, ChatGPT-ga yuboring. U sizga tayyor HTML fayl beradi.", "Ушбу йўриқномани нусхалаб, ChatGPT-га юборинг. У сизга тайёр HTML файл беради.")}
                  </p>
                  <textarea
                    readOnly
                    className="flex-1 w-full bg-panel border border-border rounded-lg p-2 text-[10px] font-mono text-content-muted outline-none resize-none min-h-[120px]"
                    value={aiPromptText}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 mt-auto">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 rounded-xl bg-surface border border-border font-bold text-content"
                  >
                    {t("Bekor qilish", "Бекор қилиш")}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-purple-600 text-white font-bold shadow-md shadow-purple-600/20"
                  >
                    {t("Saqlash", "Сақлаш")}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteSlug && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-panel border border-border shadow-2xl rounded-3xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-base font-bold text-content">
              {t("Ushbu shablonni o'chirishni tasdiqlaysizmi?", "Ушбу шаблонни ўчиришни тасдиқлайсизми?")}
            </h3>
            <p className="text-xs text-content-muted">
              {t("Bu amalni orqaga qaytarib bo'lmaydi.", "Бу амални орқага қайтариб бўлмайди.")}
            </p>
            <div className="flex gap-3 justify-end pt-2">
              <button
                onClick={() => setDeleteSlug(null)}
                className="px-4 py-2 rounded-xl bg-surface border border-border text-xs font-bold text-content hover:bg-panel"
              >
                {t("Bekor qilish", "Бекор қилиш")}
              </button>
              <button
                onClick={() => deleteTemplate(deleteSlug)}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs"
              >
                {t("O'chirish", "Ўчириш")}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
