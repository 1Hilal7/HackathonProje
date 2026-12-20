import type { WorkshopPartner } from "@/types/domain";

export function PartnerEditor({ profile, save, cancel }: {
  profile?: WorkshopPartner;
  save: (partner: WorkshopPartner) => void;
  cancel: () => void;
}) {
  const expiry = profile?.capacityExpiry ? new Date(profile.capacityExpiry) : null;
  const localExpiry = expiry ? new Date(expiry.getTime() - expiry.getTimezoneOffset() * 60000).toISOString().slice(0,16) : "";
  return <form className="panel editor" onSubmit={event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const get = (name: string) => String(data.get(name) ?? "").trim();
    const sampleApproved = Boolean(get("approved"));
    const rate = Number(get("rate"));
    save({
      ...profile, id: profile?.id ?? crypto.randomUUID(), alias: get("name"),
      role: sampleApproved ? "approved_subcontractor" : "candidate_subcontractor",
      region: get("region"), machineSpec: get("machine"),
      confirmedAvailableHours: Number(get("hours")), capacityConfirmedAt: new Date().toISOString(),
      capacityValidUntil: get("expiry").replace("T"," ") || "Teyit bekliyor",
      capacityExpiry: get("expiry") ? new Date(get("expiry")).toISOString() : undefined,
      sampleApproved, sampleRevision: get("revision").toUpperCase(),
      sampleNote: sampleApproved ? "Kullanıcı tarafından onaylandı" : "Numune teyidi bekleniyor",
      unitProcessingCostTry: rate, internalProcessingCostTry: rate,
      coordinationLogisticsCostTry: Number(get("cost")), cashLimitTry: profile?.cashLimitTry ?? 0,
      onTimeDeliveryRate: profile?.onTimeDeliveryRate ?? "Bilinmiyor", localProfile: true,
    });
  }}>
    <h2>{profile ? "Ortağı düzenle" : "Yeni üretim ortağı"}</h2>
    <p>Profil tüm siparişlerde kullanılır. Düzenleme sonrası teknik uygunluğu yeniden doğrulayın.</p>
    <div className="editor-grid">
      <label>Atölye adı<input required pattern=".*\S.*" name="name" defaultValue={profile?.alias.split(" — ")[0]} /></label>
      <label>Bölge<input required pattern=".*\S.*" name="region" defaultValue={profile?.region} /></label>
      <label>Uzmanlık ve tezgâh<input required pattern=".*\S.*" name="machine" defaultValue={profile?.machineSpec} /></label>
      <label>Kapasite (saat)<input required type="number" min="0" max="1000000" name="hours" defaultValue={profile?.confirmedAvailableHours} /></label>
      <label>Geçerlilik sonu (yerel saat)<input type="datetime-local" name="expiry" defaultValue={localExpiry} /></label>
      <label>Numune revizyonu<input name="revision" defaultValue={profile?.sampleRevision} /></label>
      <label>İşleme (TL/adet)<input required type="number" min="0.01" max="10000000" step=".01" name="rate" defaultValue={profile?.unitProcessingCostTry} /></label>
      <label>Koordinasyon ve lojistik (TL)<input required type="number" min="0" max="100000000" step=".01" name="cost" defaultValue={profile?.coordinationLogisticsCostTry} /></label>
    </div>
    <label><input type="checkbox" name="approved" defaultChecked={profile?.sampleApproved} /> İlk parça numunesi onaylandı</label>
    <div className="tool-row"><button className="primary-button">Ortağı kaydet</button><button className="secondary-button" type="button" onClick={cancel}>Vazgeç</button></div>
  </form>;
}
