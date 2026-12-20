"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity, Leaf, FileCheck, ChevronDown, ChevronRight, ClipboardList, Database, Factory, FileSearch,
  LayoutDashboard, Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun, X,
} from "lucide-react";
import type { OrderRequirement } from "@/types/domain";

export const views = [
  { id: "tender", label: "İhale gir", icon: ClipboardList },
  { id: "cockpit", label: "Genel Bakış", icon: LayoutDashboard },
  { id: "clauses", label: "İhaleler ve siparişler", icon: FileSearch },
  { id: "workshops", label: "Firma eşleştirme", icon: Factory },
  { id: "finance", label: "Finans ve Risk", icon: Activity },
  { id: "impact", label: "Sürdürülebilirlik", icon: Leaf },
  { id: "records", label: "Karar ve Raporlar", icon: FileCheck },
] as const;

export type WorkspaceView = (typeof views)[number]["id"];

interface WorkspaceShellProps {
  view: WorkspaceView;
  onView: (view: WorkspaceView) => void;
  order: OrderRequirement;
  orders: OrderRequirement[];
  onOrder: (id: string) => void;
  openClauses: number;
  onSummary: () => void;
  children: ReactNode;
}

export function WorkspaceShell({
  view, onView, order, orders, onOrder, openClauses, onSummary, children,
}: WorkspaceShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);


  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 900px)");
    function closeDrawer() {
      if (desktop.matches) drawer.current?.close();
    }
    desktop.addEventListener("change", closeDrawer);
    return () => desktop.removeEventListener("change", closeDrawer);
  }, []);

  function navigation(compact: boolean, mobile: boolean) {
    return (
      <>
        <div className="sidebar-brand">
          <div className="brand-icon"><Factory size={20} strokeWidth={1.8} /></div>
          {!compact && <div><strong>KOBİ-Konsorsiyum</strong><small>Ortak üretim kararı</small></div>}
        </div>
        <nav aria-label="Ana navigasyon" className="sidebar-nav">
          {!compact && <p className="sidebar-label">Çalışma alanı</p>}
          {views.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className="sidebar-link"
              aria-current={view === id ? "page" : undefined}
              aria-label={label}
              title={compact ? label : undefined}
              onClick={() => {
                if (mobile) drawer.current?.close();
                onView(id);
              }}
            >
              <Icon size={18} />
              {!compact && <span>{label}</span>}
              {id === "clauses" && openClauses > 0 && (
                <span className="sidebar-count" aria-hidden="true">{openClauses}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-demo" title="Yerel çalışma alanı verisi">
            <Database size={16} />
            {!compact && <div><strong>Yerel çalışma alanı</strong><small>Bu tarayıcıda saklanır</small></div>}
          </div>
          {!mobile && (
            <button
              type="button"
              className="sidebar-link"
              aria-label={compact ? "Menüyü genişlet" : "Menüyü daralt"}
              title={compact ? "Menüyü genişlet" : undefined}
              aria-expanded={!compact}
              onClick={() => setCollapsed((value) => !value)}
            >
              {compact ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
              {!compact && <span>Menüyü daralt</span>}
            </button>
          )}
        </div>
      </>
    );
  }

  return (
    <div className="workspace">
      <a href="#main-content" className="skip-link">İçeriğe geç</a>
      <aside className={`sidebar sidebar-desktop ${collapsed ? "sidebar-compact" : ""}`}>
        {navigation(collapsed, false)}
      </aside>
      <dialog
        ref={drawer}
        className="mobile-drawer sidebar"
        aria-label="Çalışma alanı menüsü"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="drawer-inner">
          <button type="button" className="drawer-close" aria-label="Menüyü kapat" onClick={() => drawer.current?.close()}>
            <X size={19} />
          </button>
          {navigation(false, true)}
        </div>
      </dialog>
      <div className="workspace-main">
        <header className="topbar">
          <div className="topbar-inner">
            <div className="breadcrumb">
              <button type="button" className="icon-button mobile-menu" aria-label="Menüyü aç"
                aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}><Menu size={19} /></button>
              <span className="breadcrumb-root">KOBİ-Konsorsiyum</span>
              <ChevronRight className="breadcrumb-root" size={14} />
              <span>{order.custom ? "Yerel sipariş" : "Sentetik demo"}</span>
            </div>
            <div className="top-actions">
              <label className="order-select">
                <span className="sr-only">Talep dosyası</span>
                <FileSearch size={16} aria-hidden="true" />
                <select value={order.id} onChange={(event) => onOrder(event.target.value)}>
                  {orders.map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.custom ? item.title : item.channel === "private_rfq" ? "Özel RFQ" : "Kamu alımı"} · {item.code.split(" ")[0]}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </label>
              <button type="button" className="icon-button" aria-label={dark ? "Açık temaya geç" : "Koyu temaya geç"}
                title={dark ? "Açık tema" : "Koyu tema"} onClick={() => setDark((value) => !value)}>
                {dark ? <Sun size={17} /> : <Moon size={17} />}
              </button>
              <button type="button" className="primary-button summary-button" onClick={onSummary}>
                <ClipboardList size={17} /><span>İş bölümü tutanağı</span>
              </button>
            </div>
          </div>
        </header>
        <main className="work-content" id="main-content" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
