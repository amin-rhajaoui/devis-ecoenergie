"use client";

import { useState, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { generateDevisPDF, type DevisData } from "@/lib/generate-pdf";

function formatFR(n: number, decimals = 2): string {
  const fixed = Math.abs(n).toFixed(decimals);
  const parts = fixed.split(".");
  const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return decimals > 0 ? `${intPart},${parts[1]}` : intPart;
}

const today = () => {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
};

// ── BAT-EN-107 : kWh cumac / m² (avant facteur secteur) ──
const KWH_TABLE: Record<string, Record<string, number>> = {
  H1: { electricite: 1800, combustible: 2800 },
  H2: { electricite: 1400, combustible: 2100 },
  H3: { electricite: 1000, combustible: 1500 },
};

// Facteurs correctifs par secteur (BAT-EN-107)
const FACTEUR_SECTEUR: Record<string, number> = {
  Commerce: 0.6,
  Bureaux: 0.6,
  Enseignement: 0.6,
  "Hotellerie-Restauration": 0.7,
  Sante: 1.3,
  Autres: 0.6,
};

// Prix du MWh cumac (marché EMMY ~4.50 €/MWh cumac)
const PRIX_MWH_CUMAC_DEFAUT = 4.5;
const PRIX_UNITAIRE_DEFAUT = 115 / 3; // 38,333... €/m²

export default function DevisForm() {
  const [form, setForm] = useState({
    numeroDevis: "EEG-2026-",
    numeroClient: "ERG-EEG-2026-",
    date: today(),
    datePrevisite: today(),
    clientNom: "",
    clientSiret: "",
    clientAdresse: "",
    clientCodePostal: "",
    clientVille: "",
    clientTel: "",
    clientMail: "",
    clientRepresentant: "",
    clientFonction: "GERANT",
    clientSecteur: "Commerce",
    travauxNomSite: "",
    travauxAdresse: "",
    travauxCodePostal: "",
    travauxVille: "",
    surface: "",
    zoneClimatique: "H1",
    typeChauffage: "combustible",
    prixUnitaire: PRIX_UNITAIRE_DEFAUT.toFixed(3),
    tauxTVA: "20",
    prixMWhCumac: PRIX_MWH_CUMAC_DEFAUT.toString(),
    primeCEEManuelle: "",
    kwhCumacManuel: "",
  });

  const [manualPrime, setManualPrime] = useState(false);
  const [manualKwh, setManualKwh] = useState(false);

  const set = useCallback(
    (key: string, value: string) => setForm((f) => ({ ...f, [key]: value })),
    []
  );

  const surface = parseFloat(form.surface) || 0;
  const prixUnitaire = parseFloat(form.prixUnitaire) || PRIX_UNITAIRE_DEFAUT;
  const tauxTVA = parseFloat(form.tauxTVA) || 20;
  const prixMWhCumac = parseFloat(form.prixMWhCumac) || PRIX_MWH_CUMAC_DEFAUT;

  // Calcul auto kWh Cumac via la table BAT-EN-107
  const coeffBase =
    KWH_TABLE[form.zoneClimatique]?.[form.typeChauffage] ?? 2800;
  const facteur = FACTEUR_SECTEUR[form.clientSecteur] ?? 0.6;
  const coeffKwhParM2 = coeffBase * facteur;

  const kwhCumac = useMemo(() => {
    if (manualKwh && form.kwhCumacManuel) return parseFloat(form.kwhCumacManuel) || 0;
    return surface * coeffKwhParM2;
  }, [surface, coeffKwhParM2, manualKwh, form.kwhCumacManuel]);

  const primeCEE = useMemo(() => {
    if (manualPrime && form.primeCEEManuelle) return parseFloat(form.primeCEEManuelle) || 0;
    return Math.round(((kwhCumac / 1000) * prixMWhCumac) * 100) / 100;
  }, [kwhCumac, prixMWhCumac, manualPrime, form.primeCEEManuelle]);

  const totalHT = Math.round(surface * prixUnitaire * 100) / 100;
  const totalTVA = Math.round(totalHT * (tauxTVA / 100) * 100) / 100;
  const totalTTC = Math.round((totalHT + totalTVA) * 100) / 100;
  const resteAPayer = Math.round((totalTTC - primeCEE) * 100) / 100;

  const handleGenerate = () => {
    if (!form.clientNom || !surface) {
      alert("Veuillez remplir au minimum le nom du client et la surface.");
      return;
    }
    const data: DevisData = {
      ...form,
      surface,
      prixUnitaireHT: prixUnitaire,
      tauxTVA,
      kwhCumac,
      primeCEE,
    };
    generateDevisPDF(data);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-full bg-green-600 flex items-center justify-center">
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13.5 2.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75" />
          </svg>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-green-700">ECO ENERGIE GREEN</h1>
          <p className="text-sm text-gray-500">
            Devis isolation toitures-terrasses | HP flottante | BAT-EN-107
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: Form */}
        <div className="lg:col-span-2 space-y-5">
          {/* Infos Devis */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Informations du devis</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="numeroDevis">N° Devis</Label>
                  <Input id="numeroDevis" value={form.numeroDevis} onChange={(e) => set("numeroDevis", e.target.value)} placeholder="EEG-2026-0478" />
                </div>
                <div>
                  <Label htmlFor="numeroClient">N° Client</Label>
                  <Input id="numeroClient" value={form.numeroClient} onChange={(e) => set("numeroClient", e.target.value)} placeholder="ERG-EEG-2026-0478" />
                </div>
                <div>
                  <Label htmlFor="date">Date</Label>
                  <Input id="date" value={form.date} onChange={(e) => set("date", e.target.value)} placeholder="30/03/2026" />
                </div>
                <div>
                  <Label htmlFor="datePrevisite">Date de prévisite</Label>
                  <Input id="datePrevisite" value={form.datePrevisite} onChange={(e) => set("datePrevisite", e.target.value)} placeholder="30/03/2026" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Client */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Informations client</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Label htmlFor="clientNom">Nom de la société *</Label>
                  <Input id="clientNom" value={form.clientNom} onChange={(e) => set("clientNom", e.target.value)} placeholder="DELTA" />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="clientSiret">SIRET</Label>
                  <Input id="clientSiret" value={form.clientSiret} onChange={(e) => set("clientSiret", e.target.value)} placeholder="99443887700015" />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="clientAdresse">Adresse</Label>
                  <Input id="clientAdresse" value={form.clientAdresse} onChange={(e) => set("clientAdresse", e.target.value)} placeholder="52 RUE DELPECH" />
                </div>
                <div>
                  <Label htmlFor="clientCodePostal">Code postal</Label>
                  <Input id="clientCodePostal" value={form.clientCodePostal} onChange={(e) => set("clientCodePostal", e.target.value)} placeholder="80000" />
                </div>
                <div>
                  <Label htmlFor="clientVille">Ville</Label>
                  <Input id="clientVille" value={form.clientVille} onChange={(e) => set("clientVille", e.target.value)} placeholder="AMIENS" />
                </div>
                <div>
                  <Label htmlFor="clientTel">Téléphone</Label>
                  <Input id="clientTel" value={form.clientTel} onChange={(e) => set("clientTel", e.target.value)} placeholder="06-79-81-85-32" />
                </div>
                <div>
                  <Label htmlFor="clientMail">Email</Label>
                  <Input id="clientMail" value={form.clientMail} onChange={(e) => set("clientMail", e.target.value)} placeholder="contact@societe.fr" />
                </div>
                <div>
                  <Label htmlFor="clientRepresentant">Représentant</Label>
                  <Input id="clientRepresentant" value={form.clientRepresentant} onChange={(e) => set("clientRepresentant", e.target.value)} placeholder="NOM PRENOM" />
                </div>
                <div>
                  <Label htmlFor="clientFonction">Fonction</Label>
                  <Input id="clientFonction" value={form.clientFonction} onChange={(e) => set("clientFonction", e.target.value)} placeholder="GERANT" />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="clientSecteur">Secteur d&apos;activité</Label>
                  <Select value={form.clientSecteur} onValueChange={(v) => v && set("clientSecteur", v)}>
                    <SelectTrigger id="clientSecteur"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Commerce">Commerce</SelectItem>
                      <SelectItem value="Bureaux">Bureaux</SelectItem>
                      <SelectItem value="Enseignement">Enseignement</SelectItem>
                      <SelectItem value="Hotellerie-Restauration">Hôtellerie-Restauration</SelectItem>
                      <SelectItem value="Sante">Santé</SelectItem>
                      <SelectItem value="Autres">Autres</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Adresse travaux */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Adresse des travaux</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Label htmlFor="travauxNomSite">Nom du site</Label>
                  <Input id="travauxNomSite" value={form.travauxNomSite} onChange={(e) => set("travauxNomSite", e.target.value)} placeholder="HYPERMARCHE AUCHAN" />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="travauxAdresse">Adresse</Label>
                  <Input id="travauxAdresse" value={form.travauxAdresse} onChange={(e) => set("travauxAdresse", e.target.value)} placeholder="RN 1 ROUTE DE PARIS" />
                </div>
                <div>
                  <Label htmlFor="travauxCodePostal">Code postal</Label>
                  <Input id="travauxCodePostal" value={form.travauxCodePostal} onChange={(e) => set("travauxCodePostal", e.target.value)} placeholder="80480" />
                </div>
                <div>
                  <Label htmlFor="travauxVille">Ville</Label>
                  <Input id="travauxVille" value={form.travauxVille} onChange={(e) => set("travauxVille", e.target.value)} placeholder="DURY" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* HP Flottante CEE */}
          <Card className="border-green-200 bg-green-50/30">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">HP Flottante CEE — BAT-EN-107</CardTitle>
                {(manualPrime || manualKwh) && (
                  <button
                    type="button"
                    onClick={() => { setManualPrime(false); setManualKwh(false); set("primeCEEManuelle", ""); set("kwhCumacManuel", ""); }}
                    className="text-xs text-green-700 hover:text-green-900 underline cursor-pointer"
                  >
                    Repasser en auto
                  </button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Zone + Chauffage */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Zone climatique</Label>
                  <Select value={form.zoneClimatique} onValueChange={(v) => v && set("zoneClimatique", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="H1">H1 — Nord / Est / Centre</SelectItem>
                      <SelectItem value="H2">H2 — Ouest / Sud-Ouest</SelectItem>
                      <SelectItem value="H3">H3 — Méditerranée</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Type de chauffage</Label>
                  <Select value={form.typeChauffage} onValueChange={(v) => v && set("typeChauffage", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="combustible">Combustible (gaz, fioul)</SelectItem>
                      <SelectItem value="electricite">Électricité</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Coeff affiché */}
              <div className="rounded-md bg-white border border-green-100 p-3 text-xs text-gray-600 space-y-1">
                <div className="flex justify-between">
                  <span>Coeff. base BAT-EN-107</span>
                  <span className="font-medium">{formatFR(coeffBase, 0)} kWh cumac/m²</span>
                </div>
                <div className="flex justify-between">
                  <span>Facteur secteur ({form.clientSecteur})</span>
                  <span className="font-medium">x {facteur}</span>
                </div>
                <Separator className="my-1" />
                <div className="flex justify-between font-semibold text-green-800">
                  <span>Coeff. final</span>
                  <span>{formatFR(coeffKwhParM2, 0)} kWh cumac/m²</span>
                </div>
              </div>

              {/* Surface */}
              <div>
                <Label htmlFor="surface" className="text-sm font-semibold">Surface (m²) *</Label>
                <Input
                  id="surface"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.surface}
                  onChange={(e) => set("surface", e.target.value)}
                  placeholder="878.00"
                  className="text-lg font-semibold"
                />
              </div>

              <Separator />

              {/* Champs ajustables */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-sm">
                    Prix unitaire HT (€/m²)
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.001"
                    value={form.prixUnitaire}
                    onChange={(e) => set("prixUnitaire", e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-sm">Taux TVA (%)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.1"
                    value={form.tauxTVA}
                    onChange={(e) => set("tauxTVA", e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-sm">
                    Kwh Cumac
                    {!manualKwh && <span className="ml-1 text-xs text-green-600">auto</span>}
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={manualKwh ? form.kwhCumacManuel : (surface > 0 ? kwhCumac.toFixed(2) : "")}
                    onChange={(e) => { set("kwhCumacManuel", e.target.value); setManualKwh(true); }}
                    placeholder={surface > 0 ? formatFR(kwhCumac) : "—"}
                  />
                </div>
                <div>
                  <Label className="text-sm">
                    Prix MWh cumac (€)
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.prixMWhCumac}
                    onChange={(e) => set("prixMWhCumac", e.target.value)}
                    placeholder="4.50"
                  />
                  <p className="text-[10px] text-gray-400 mt-0.5">Cotation EMMY</p>
                </div>
                <div className="col-span-2">
                  <Label className="text-sm">
                    Prime CEE (€)
                    {!manualPrime && <span className="ml-1 text-xs text-green-600">auto</span>}
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={manualPrime ? form.primeCEEManuelle : (surface > 0 ? primeCEE.toFixed(2) : "")}
                    onChange={(e) => { set("primeCEEManuelle", e.target.value); setManualPrime(true); }}
                    placeholder={surface > 0 ? formatFR(primeCEE) : "—"}
                    className="font-semibold text-green-800"
                  />
                  {!manualPrime && surface > 0 && (
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      = {formatFR(kwhCumac)} kWh / 1000 x {formatFR(prixMWhCumac)} €
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT: Recap */}
        <div className="space-y-5">
          <Card className="sticky top-4">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Récapitulatif</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Infos CEE */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Surface</span>
                  <span className="font-medium">{surface > 0 ? `${formatFR(surface)} m²` : "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Zone</span>
                  <span className="font-medium">{form.zoneClimatique} / {form.typeChauffage === "combustible" ? "Comb." : "Élec."}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Kwh Cumac</span>
                  <span className="font-medium">{kwhCumac > 0 ? formatFR(kwhCumac, 2) : "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Prime CEE</span>
                  <span className="font-semibold text-green-700">{primeCEE > 0 ? `${formatFR(primeCEE)} €` : "—"}</span>
                </div>
              </div>

              <Separator />

              {/* Totaux */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Total HT</span>
                  <span className="font-semibold">{surface > 0 ? `${formatFR(totalHT)} €` : "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">TVA {form.tauxTVA}%</span>
                  <span>{surface > 0 ? `${formatFR(totalTVA)} €` : "—"}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>Total TTC</span>
                  <span>{surface > 0 ? `${formatFR(totalTTC)} €` : "—"}</span>
                </div>
                <div className="flex justify-between text-green-700">
                  <span>Prime CEE</span>
                  <span>{primeCEE > 0 ? `- ${formatFR(primeCEE)} €` : "—"}</span>
                </div>

                <Separator />

                <div className="flex justify-between text-base font-bold text-red-600">
                  <span>Reste à payer</span>
                  <span>{surface > 0 ? `${formatFR(resteAPayer)} €` : "—"}</span>
                </div>
              </div>

              <Button
                onClick={handleGenerate}
                className="w-full mt-4 bg-green-700 hover:bg-green-800 text-white cursor-pointer"
                size="lg"
              >
                <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Générer le PDF
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
