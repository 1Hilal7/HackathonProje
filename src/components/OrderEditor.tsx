import { useState } from "react";
import { fields, type Field, type Draft } from "@/lib/rfq";
import type { OrderRequirement } from "@/types/domain";

export interface Scan {
  draft: Draft;
  order: OrderRequirement;
}

export function OrderEditor({ scan, save, cancel }: {
  scan: Scan; save: (order: OrderRequirement) => void; cancel: () => void;
}) {
  const [error, setError] = useState("");
  return <form className="panel" onSubmit={event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (key: Field) => String(data.get(key) ?? "").trim();
    const number = (key: Field) => value(key) ? Number(value(key).replace(",", ".")) : NaN;
    const quantity = number("quantity");
    const unitPriceTry = number("unitPriceTry");
    const clauses = [...scan.order.extractedClauses];
    for (const key of ["advance", "product", "confidentiality"] as const) {
      if (value(key) && !clauses.some(c => c.id === key)) {
        clauses.push({ id: key, label: fields[key], value: value(key), sourceQuote: "",
          sourceRef: "Manuel giriş", severity: "critical", verifiedByHuman: false });
      }
    }
    const order = {
      ...scan.order,
      channel: data.get("channel") === "public_tender" ? "public_tender" as const : "private_rfq" as const,
      product: value("product"), advance: value("advance"), confidentiality: value("confidentiality"),
      title: String(data.get("title")).trim(), custom: true, quantity, unitPriceTry,
      totalRevenueTry: value("totalRevenueTry") ? number("totalRevenueTry") : Math.round(quantity * unitPriceTry * 100) / 100,
      paymentAfterAcceptanceDays: number("paymentAfterAcceptanceDays"), deliveryDays: number("deliveryDays"),
      penaltyRatePerDay: number("penalty") / 100, materialCostTotalTry: number("materialCostTotalTry"),
      hoursPerUnit: number("hoursPerUnit"), toleranceSpec: value("toleranceSpec"), revision: value("revision").toUpperCase(),
      sampleRule: value("sampleRule"), drawingReleaseRule: value("drawingReleaseRule"),
      subcontractingAllowed: value("permission") === "yes" ? true : value("permission") === "no" ? false : null,
      technicalApprovals: [],
      extractedClauses: clauses.map(c => ({ ...c, verifiedByHuman: false, value: c.id === "permission"
        ? ({yes:"İzinli",no:"Yasak"}[value("permission")] ?? "Belirsiz") : value(c.id as Field) })),
    };
    const amounts = [quantity, unitPriceTry, order.totalRevenueTry, order.hoursPerUnit, order.materialCostTotalTry, order.deliveryDays];
    if (amounts.some(n => !Number.isFinite(n) || n <= 0 || n > 1e10) ||
      ![quantity, order.deliveryDays, order.paymentAfterAcceptanceDays].every(Number.isSafeInteger) ||
      !(order.paymentAfterAcceptanceDays >= 0 && order.paymentAfterAcceptanceDays <= 36500) ||
      !(order.penaltyRatePerDay >= 0 && order.penaltyRatePerDay <= 1) ||
      Math.abs(quantity * unitPriceTry - order.totalRevenueTry) > .005 ||
      order.hoursPerUnit > 10000 || order.hoursPerUnit < 0.0001 || order.quantity > 10000000 || order.deliveryDays > 36500 || !order.revision || !order.toleranceSpec || !order.sampleRule || !order.drawingReleaseRule) {
      setError("Pozitif miktar, fiyat ve maliyet girin. Toplam miktar × fiyat olmalı. Gün ve adet tam sayı, ceza %0–100 olmalı.");
      return;
    }
    if (clauses.some(c => !value(c.id as Field) && c.id !== "permission")) {
      setError("Kaynakta tespit edilen boş maddeleri doğrulayın veya belirsizliği yazın.");
      return;
    }
    save(order);
  }}>
    <h2 className="font-bold">Sipariş girdilerini doğrulayın</h2>
    <label className="grid gap-1">Dosya türü
      <select name="channel" className="source-text" defaultValue={scan.order.channel}>
        <option value="private_rfq">Özel sektör ihalesi veya sipariş</option>
        <option value="public_tender">Kamu ihalesi</option>
      </select>
    </label>
    <label className="grid gap-1">İhale veya sipariş adı<input name="title" className="source-text" required pattern=".*\S.*" defaultValue={scan.order.title} /></label>
    <p className="panel-footnote">{scan.order.analysisMode} · Doğrulama bekleniyor. TL tutarlarını binlik ayırıcı olmadan girin. Boş toplam miktar ve fiyattan hesaplanır. Atölyeler ve finans varsayımları sentetiktir.</p>
    <details><summary>Kaynak metin</summary><pre className="source-text">{scan.order.rawDocumentText}</pre></details>
    <div className="grid gap-3 sm:grid-cols-2 my-4">
      {(Object.keys(fields) as Field[]).map(key => <label key={key} className="grid gap-1 text-xs">
        {fields[key]}
        {key === "permission" ? <select className="source-text" name={key} defaultValue={scan.draft[key].value}>
          <option value="">Belirsiz</option><option value="yes">İzinli</option><option value="no">Yasak</option>
        </select> : <input className="source-text min-w-0 w-full" name={key} required={ !["totalRevenueTry","product","advance","confidentiality"].includes(key) } defaultValue={scan.draft[key].value} />}
        <small className="break-words">{scan.draft[key].model ? "Meta AI · " : ""}{scan.draft[key].quote || "Kaynak bulunamadı"}</small>
      </label>)}
    </div>
    {error && <p role="alert" className="text-risk">{error}</p>}
    <div className="flex gap-2"><button className="primary-button">Kaydet ve firmaları karşılaştır</button>
      <button type="button" className="secondary-button" onClick={cancel}>Önceki dosyaya dön</button></div>
  </form>;
}
