import jsPDF from "jspdf";

export interface DevisData {
  numeroDevis: string;
  numeroClient: string;
  date: string;
  datePrevisite: string;
  clientNom: string;
  clientSiret: string;
  clientAdresse: string;
  clientCodePostal: string;
  clientVille: string;
  clientTel: string;
  clientMail: string;
  clientRepresentant: string;
  clientFonction: string;
  clientSecteur: string;
  travauxNomSite: string;
  travauxAdresse: string;
  travauxCodePostal: string;
  travauxVille: string;
  surface: number;
  prixUnitaireHT: number;
  tauxTVA: number;
  kwhCumac: number;
  primeCEE: number;
}

function formatFR(n: number, decimals = 2): string {
  const fixed = Math.abs(n).toFixed(decimals);
  const parts = fixed.split(".");
  const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return decimals > 0 ? `${intPart},${parts[1]}` : intPart;
}

export function generateDevisPDF(data: DevisData): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const pageW = 210;
  const mL = 15;
  const mR = 15;
  const cW = pageW - mL - mR;

  // Calculations
  const totalHT = Math.round(data.surface * data.prixUnitaireHT * 100) / 100;
  const totalTVA = Math.round(totalHT * (data.tauxTVA / 100) * 100) / 100;
  const totalTTC = Math.round((totalHT + totalTVA) * 100) / 100;
  const resteAPayer = Math.round((totalTTC - data.primeCEE) * 100) / 100;

  // ──────────────── LOGO ────────────────
  // Leaf circle
  doc.setFillColor(76, 153, 0);
  doc.circle(mL + 5, 16, 5, "F");
  doc.setFillColor(255, 255, 255);
  // Simple leaf shape inside circle
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.8);
  doc.line(mL + 3, 18, mL + 7, 14);
  doc.line(mL + 5, 13, mL + 5, 19);

  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(76, 153, 0);
  doc.text("ECO", mL + 12, 14);
  doc.text("ENERGIE", mL + 12, 20);
  doc.setFontSize(10);
  doc.setTextColor(120, 180, 50);
  doc.setFont("helvetica", "normal");
  doc.text("GREEN", mL + 44, 20);

  // ──────────────── DEVIS BANNER ────────────────
  const bY = 32;
  doc.setFillColor(42, 85, 130);
  doc.roundedRect(mL, bY, cW * 0.52, 11, 1, 1, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(`DEVIS ${data.numeroDevis}`, mL + 5, bY + 7.5);

  // ──────────────── CLIENT INFO (right) ────────────────
  const rX = mL + cW * 0.53 + 3;
  let rY = bY + 2;

  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(data.clientNom.toUpperCase(), rX, rY);
  rY += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(`Siret : ${data.clientSiret}`, rX, rY);
  rY += 3.8;
  doc.text(data.clientAdresse, rX, rY);
  rY += 3.8;
  doc.text(`${data.clientCodePostal} ${data.clientVille.toUpperCase()}`, rX, rY);
  rY += 3.8;
  doc.text(`Tél : ${data.clientTel}`, rX, rY);
  rY += 3.8;
  doc.text(`Mail : ${data.clientMail}`, rX, rY);
  rY += 3.8;
  doc.text(
    `Représenté par : ${data.clientRepresentant.toUpperCase()}, ${data.clientFonction.toUpperCase()}`,
    rX,
    rY
  );
  rY += 3.8;
  doc.text(
    `Bâtiment tertiaire / Secteur d'activité : ${data.clientSecteur}`,
    rX,
    rY
  );

  // ──────────────── LEFT INFO ────────────────
  let lY = bY + 16;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(0, 0, 0);
  doc.text(`Numéro Client : ${data.numeroClient}`, mL, lY);
  lY += 4;
  doc.text(`Date : ${data.date}`, mL, lY);
  lY += 4;
  doc.text(`Date de prévisite : ${data.datePrevisite}`, mL, lY);
  lY += 6;
  doc.setFont("helvetica", "bold");
  doc.text("ADRESSE DES TRAVAUX :", mL, lY);
  lY += 4;
  doc.setFont("helvetica", "normal");
  doc.text(data.travauxNomSite.toUpperCase(), mL, lY);
  lY += 4;
  doc.text(data.travauxAdresse.toUpperCase(), mL, lY);
  lY += 4;
  doc.text(
    `${data.travauxCodePostal} ${data.travauxVille.toUpperCase()}`,
    mL,
    lY
  );

  // ──────────────── TABLE HEADER ────────────────
  const tY = 92;
  // Main blue bar
  doc.setFillColor(65, 120, 180);
  doc.rect(mL, tY, cW * 0.62, 7, "F");
  // Column headers background (slightly different blue)
  doc.setFillColor(55, 105, 160);
  doc.rect(mL + cW * 0.62, tY, cW * 0.22, 7, "F");
  // Red accent for TVA
  doc.setFillColor(170, 55, 55);
  doc.rect(mL + cW * 0.84, tY, cW * 0.16, 7, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("Détail", mL + 3, tY + 5);
  doc.setFontSize(7);
  doc.text("Quantité", mL + cW * 0.62 + 2, tY + 5);
  doc.text("P.U HT", mL + cW * 0.72 + 1, tY + 5);
  doc.text("Total HT", mL + cW * 0.82, tY + 5);
  doc.text("TVA", mL + cW * 0.93, tY + 5);

  // ──────────────── DETAIL CONTENT ────────────────
  let dY = tY + 13;
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text("- Isolation des toitures-terrasses", mL + 2, dY);
  dY += 4;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);

  const desc =
    "Opération entrant dans le dispositif de prime C.E.E. (Certificat d'Economie d'Energie), conforme aux recommandations de la fiche technique N°BAT-EN-107 de C.E.E décrites par le ministère de la Transition énergétique.";
  const descL = doc.splitTextToSize(desc, cW * 0.58);
  doc.text(descL, mL + 2, dY);
  dY += descL.length * 3.2 + 3;

  doc.text(`Kwh Cumac : ${formatFR(data.kwhCumac, 2)}`, mL + 2, dY);
  dY += 3.5;
  doc.text(`Prime CEE : ${formatFR(data.primeCEE, 2)} €`, mL + 2, dY);
  dY += 4;

  const mat =
    "- Matériel(s) fourni(s) et mis en place par notre société ECO ENERGIE GREEN, représentée par\nEL KIHEL ABDESSAMAD, SIRET 80491885200042, Code APE 4322B";
  const matL = doc.splitTextToSize(mat, cW * 0.58);
  doc.text(matL, mL + 2, dY);
  dY += matL.length * 3.2 + 5;

  // Item line
  const itemDesc =
    "- Mise en place d'un doublage extérieur isolant en toiture terrasse ou couverture de pente inférieure à 5 %.";
  const itemL = doc.splitTextToSize(itemDesc, cW * 0.55);
  doc.text(itemL, mL + 2, dY);

  // Right-side values aligned with first line
  doc.setFontSize(7);
  doc.text(
    `${formatFR(data.surface, 2)} m2`,
    mL + cW * 0.62 + 2,
    dY
  );
  doc.text(`${formatFR(data.prixUnitaireHT, 3)} €`, mL + cW * 0.72 + 1, dY);
  doc.text(
    `${formatFR(totalHT, 2)} €`,
    mL + cW * 0.82,
    dY
  );
  doc.text(`${data.tauxTVA} %`, mL + cW * 0.93, dY);

  dY += itemL.length * 3.2 + 3;

  // Tech specs
  const tech =
    "Marque SOPREMA, Référence EFIGREEN ALU+ XL , Epaisseur 100 mm, Résistance thermique 4,55 m².k/w évaluée selon la norme NF EN 12664, la norme NF EN 12667 ou la norme NF EN 12939 pour les isolants non réfléchissants et selon la norme NF EN ISO 22097 pour les isolants réfléchissants.";
  const techL = doc.splitTextToSize(tech, cW * 0.58);
  doc.text(techL, mL + 2, dY);

  // ──────────────── TERMES ET CONDITIONS CEE ────────────────
  const termY = 205;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(0, 0, 0);
  doc.text("Termes et conditions CEE", mL, termY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(5.5);
  const terms = `Les travaux ou prestations objet du présent document donneront lieu à une contribution financière de VERTIGO (SIREN 834 398 976), versée par VERTIGO dans le cadre de son rôle actif et incitatif, sous forme de prime*, directement ou via son (ses) mandataire(s), sous réserve de l'engagement de fournir exclusivement à VERTIGO les documents nécessaires à la valorisation des opérations au titre du dispositif des Certificats d'Economies d'Energie et sous réserve de la validation de l'éligibilité du dossier par VERTIGO puis par l'autorité administrative compétente. Le montant de cette contribution financière, hors champ d'application de la TVA, est susceptible de varier en fonction des travaux effectivement réalisés et du volume des CEE attribués à l'opération et est estimé à : ${formatFR(data.primeCEE, 2)} €.
Le client accepte que ECO ENERGIE GREEN collecte et traite ses données à caractère personnel pour les besoins du dépôt d'un dossier CEE sur le registre EMMY conformément aux dispositions réglementaires en vigueur et qu'il communique ces données à VERTIGO à des fins de contrôle de la conformité des opérations réalisées chez le client. VERTIGO s'engage à respecter la réglementation française et européenne relative à la protection des données à caractère personnel.`;
  const termLines = doc.splitTextToSize(terms, cW);
  doc.text(termLines, mL, termY + 5);

  // ──────────────── SIGNATURE BOX + TOTALS ────────────────
  const boxY = 245;

  // Signature box
  doc.setDrawColor(150, 150, 150);
  doc.setLineWidth(0.3);
  doc.rect(mL, boxY, cW * 0.52, 32);
  doc.setFontSize(6);
  doc.setTextColor(80, 80, 80);
  doc.text(
    "Date, nom, prénom, fonction suivis de la mention bon pour accord cachet et signature",
    mL + 2,
    boxY + 4
  );

  // Totals
  const tvX = mL + cW * 0.62;
  const valX = mL + cW - 2;
  let tpY = boxY + 6;
  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);

  doc.setFont("helvetica", "bold");
  doc.text("Total H.T", tvX, tpY);
  doc.text(`${formatFR(totalHT, 2)} €`, valX, tpY, { align: "right" });
  tpY += 5.5;

  doc.setFont("helvetica", "normal");
  doc.text(`Total TVA  ${data.tauxTVA}%`, tvX, tpY);
  doc.text(`${formatFR(totalTVA, 2)} €`, valX, tpY, { align: "right" });
  tpY += 5.5;

  doc.setFont("helvetica", "bold");
  doc.text("Total TTC", tvX, tpY);
  doc.text(`${formatFR(totalTTC, 2)} €`, valX, tpY, { align: "right" });
  tpY += 5.5;

  doc.setFont("helvetica", "normal");
  doc.text("* Prime CEE", tvX, tpY);
  doc.text(`- ${formatFR(data.primeCEE, 2)} €`, valX, tpY, {
    align: "right",
  });
  tpY += 5.5;

  doc.setFont("helvetica", "bold");
  doc.setTextColor(190, 50, 50);
  doc.text("Reste à payer", tvX, tpY);
  doc.text(`${formatFR(resteAPayer, 2)} €`, valX, tpY, { align: "right" });

  // ──────────────── MODE DE PAIEMENT ────────────────
  const payY = boxY + 35;
  doc.setDrawColor(150, 150, 150);
  doc.setLineWidth(0.2);
  doc.rect(mL, payY, cW, 5);
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text(
    "Mode de paiement : Chèques, virement ou espèce",
    mL + 2,
    payY + 3.5
  );

  // ──────────────── FOOTER ────────────────
  doc.setFontSize(5.5);
  doc.setTextColor(80, 80, 80);
  doc.text(
    "ECO ENERGIE GREEN – ZI PARIS NORD II LOT B 184 ALL DES ERABLES 93420 VILLEPINTE– 01.86.90.90.30",
    pageW / 2,
    289,
    { align: "center" }
  );
  doc.text(
    "contact@ecoenergreen.fr SASU au capital de 50 000,00 €– SIRET : 804 918 852 000 42 – TVA FR 598 049 188 52",
    pageW / 2,
    292,
    { align: "center" }
  );
  doc.setFontSize(7);
  doc.text("1/1", pageW - mR, 292, { align: "right" });

  // ──────────────── SAVE ────────────────
  doc.save(`DEVIS_${data.numeroDevis}.pdf`);
}
