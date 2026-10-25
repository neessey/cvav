/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  QrCode, UserPlus, ShieldCheck, Mail, Phone, Heart, ClipboardCheck, ArrowRight, Sparkles, Check, Copy, Printer, Award, FileText, Smartphone, X, Share2, MessageSquare,
  Users,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Search
} from "lucide-react";
import { Member, MemberGrade } from "../types";
import { uploadToCloudinary } from "../lib/upload";

// ============================================================================
// CONFIG PAIEMENT WAVE
// ============================================================================
// TODO (Yaniss) : remplace par ton vrai lien marchand Wave Business
// Format habituel : https://pay.wave.com/m/M_XXXXXXXXXXXX/c/ci/
const WAVE_BUSINESS_LINK = "https://pay.wave.com/m/M_XXXXXXXXXXXX/c/ci/";
const FRAIS_INSCRIPTION = 5000;
const FRAIS_REINSCRIPTION = 3000;

interface WavePaymentPayload {
  amount: number;
  reference: string;
  date: string;
  method: "Wave";
}

interface EnrollmentModuleProps {
  onRegisterMember: (newMember: Member) => void;
  appUrl: string; // Dynamic URL of the app
  // Liste des membres déjà inscrits, nécessaire pour la recherche en réinscription.
  // À brancher depuis le parent (même source que pour AdminDashboard).
  members?: Member[];
  // Appelé après confirmation du paiement de réinscription (3000 FCFA).
  // Le parent doit mettre à jour Firestore : statut -> "Actif" + historique de paiement.
  onRenewMember?: (memberId: string, payment: WavePaymentPayload) => void;
  // Optionnel : appelé après confirmation du paiement des frais d'inscription (5000 FCFA)
  // pour une nouvelle fiche. Le parent peut s'en servir pour marquer la fiche comme payée.
  onConfirmRegistrationPayment?: (memberId: string, payment: WavePaymentPayload) => void;
}

export default function EnrollmentModule({ onRegisterMember, appUrl, members = [], onRenewMember, onConfirmRegistrationPayment }: EnrollmentModuleProps) {
  // Navigation query check or current origin URL
  const [currentUrl, setCurrentUrl] = useState("https://ais-dev-22aqnmasfhw6xiqxmfwrci-137092896099.europe-west1.run.app");
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const loc = window.location;
      // Extract origin and path, then append client-side routing param for the enrollment tab
      const cleanUrl = `${loc.origin}${loc.pathname}?tab=enroll`;
      setCurrentUrl(cleanUrl);
    } else if (appUrl) {
      setCurrentUrl(`${appUrl}?tab=enroll`);
    }
  }, [appUrl]);

  // Mode du module : nouvelle inscription ou réinscription d'un membre existant
  const [formMode, setFormMode] = useState<"new" | "renew">("new");

  // Form Field States
  const [nom, setNom] = useState("");
  const [prenoms, setPrenoms] = useState("");
  const [genre, setGenre] = useState<"Garçon" | "Fille">("Garçon");
  const [dateNaissance, setDateNaissance] = useState("");
  const [lieuNaissance, setLieuNaissance] = useState("");
  const [lieuHabitation, setLieuHabitation] = useState("");
  const [anneeCatechese, setAnneeCatechese] = useState("1ère Année Communion");
  const [baptise, setBaptise] = useState(true);
  const [confirme, setConfirme] = useState(false);

  // Constant defaults since section 3 is omitted
  const maladieParticuliere = "Aucune";
  const groupeSanguin = "Inconnu";
  const allergie = "Aucune";

  const [parentType, setParentType] = useState<"Père" | "Mère" | "Tuteur/Tutrice">("Père");
  const [parentNom, setParentNom] = useState("");
  const [parentPrenoms, setParentPrenoms] = useState("");
  const [parentHabitation, setParentHabitation] = useState("");
  const [parentProfession, setParentProfession] = useState("");
  const [parentTelephone, setParentTelephone] = useState("");
  const [parentWhatsApp, setParentWhatsApp] = useState("");

  const [grade, setGrade] = useState<MemberGrade>(MemberGrade.BENJAMIN);

  // Child Photo upload states
  const [childPhoto, setChildPhoto] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setIsUploading(true);

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      try {
        const uploadedUrl = await uploadToCloudinary(base64String);
        setChildPhoto(uploadedUrl);
      } catch (err) {
        console.error("Error uploading child photo:", err);
        // Fallback to base64
        setChildPhoto(base64String);
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // Result success state
  const [showMemberCardId, setShowMemberCardId] = useState<string | null>(null);
  const [createdMember, setCreatedMember] = useState<Member | null>(null);

  // ==========================================================================
  // PAIEMENT WAVE — logique partagée (inscription 5000F / réinscription 3000F)
  // ==========================================================================
  // "awaiting" = lien Wave ouvert, on attend que l'utilisateur revienne sur l'onglet
  // "confirm"  = on redemande une confirmation explicite avant de valider
  // "done"     = confirmé côté client (statut réel à valider ensuite par un responsable)
  const [regPaymentStep, setRegPaymentStep] = useState<"idle" | "awaiting" | "confirm" | "done">("idle");
  const [regReference, setRegReference] = useState<string>("");

  const [renewSearchQuery, setRenewSearchQuery] = useState("");
  const [selectedRenewMember, setSelectedRenewMember] = useState<Member | null>(null);
  const [renewPaymentStep, setRenewPaymentStep] = useState<"idle" | "awaiting" | "confirm" | "done">("idle");
  const [renewReference, setRenewReference] = useState<string>("");
  const [renewNotice, setRenewNotice] = useState<string | null>(null);

  const buildWaveUrl = (amount: number, reference: string) => {
    const successUrl = `${window.location.origin}/payment-callback?reference=${reference}&status=success`;
    const errorUrl = `${window.location.origin}/payment-callback?reference=${reference}&status=failed`;
    return `${WAVE_BUSINESS_LINK}?amount=${amount}&success_url=${encodeURIComponent(successUrl)}&error_url=${encodeURIComponent(errorUrl)}`;
  };

  const openWavePayment = (amount: number, reference: string, kind: "inscription" | "reinscription") => {
    // On garde une trace locale au cas où Wave ne redirige pas automatiquement
    // vers /payment-callback (lien marchand statique) — pattern déjà utilisé
    // sur tes autres projets (visibilitychange + sessionStorage).
    sessionStorage.setItem("wave_pending_payment", JSON.stringify({ reference, amount, kind, ts: Date.now() }));
    window.open(buildWaveUrl(amount, reference), "_blank");
    if (kind === "inscription") setRegPaymentStep("awaiting");
    else setRenewPaymentStep("awaiting");
  };

  // Détecte le retour sur l'onglet après être parti payer sur Wave
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState !== "visible") return;
      const pendingRaw = sessionStorage.getItem("wave_pending_payment");
      if (!pendingRaw) return;
      try {
        const pending = JSON.parse(pendingRaw);
        if (pending.kind === "inscription" && regPaymentStep === "awaiting") {
          setRegPaymentStep("confirm");
        } else if (pending.kind === "reinscription" && renewPaymentStep === "awaiting") {
          setRenewPaymentStep("confirm");
        }
      } catch {
        // ignore
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [regPaymentStep, renewPaymentStep]);

  const handleConfirmRegistrationPayment = () => {
    if (!createdMember) return;
    const pendingRaw = sessionStorage.getItem("wave_pending_payment");
    sessionStorage.removeItem("wave_pending_payment");
    const pending = pendingRaw ? JSON.parse(pendingRaw) : null;
    const payment: WavePaymentPayload = {
      amount: FRAIS_INSCRIPTION,
      reference: pending?.reference || regReference,
      date: new Date().toISOString().split("T")[0],
      method: "Wave"
    };
    if (onConfirmRegistrationPayment) {
      onConfirmRegistrationPayment(createdMember.id, payment);
    }
    setRegPaymentStep("done");
  };

  const handleCancelRegistrationPayment = () => {
    sessionStorage.removeItem("wave_pending_payment");
    setRegPaymentStep("idle");
  };

  const handleConfirmRenewPayment = () => {
    if (!selectedRenewMember) return;
    const pendingRaw = sessionStorage.getItem("wave_pending_payment");
    sessionStorage.removeItem("wave_pending_payment");
    const pending = pendingRaw ? JSON.parse(pendingRaw) : null;
    const payment: WavePaymentPayload = {
      amount: FRAIS_REINSCRIPTION,
      reference: pending?.reference || renewReference,
      date: new Date().toISOString().split("T")[0],
      method: "Wave"
    };
    if (onRenewMember) {
      onRenewMember(selectedRenewMember.id, payment);
    }
    setRenewPaymentStep("done");
    setRenewNotice(`Réinscription de ${selectedRenewMember.prenoms} enregistrée !`);
    setTimeout(() => {
      setRenewNotice(null);
      setSelectedRenewMember(null);
      setRenewSearchQuery("");
      setRenewPaymentStep("idle");
      setRenewReference("");
    }, 2500);
  };

  const handleCancelRenewPayment = () => {
    sessionStorage.removeItem("wave_pending_payment");
    setRenewPaymentStep("idle");
  };

  const filteredRenewMembers = members
    .filter(m => {
      if (!renewSearchQuery.trim()) return false;
      const q = renewSearchQuery.toLowerCase();
      return (
        m.nom.toLowerCase().includes(q) ||
        m.prenoms.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q)
      );
    })
    .slice(0, 8);

  // Helper to dynamically calculate grade and age from date of birth
  const getGradeFromBirthdate = (birthdate: string) => {
    if (!birthdate) {
      return {
        grade: MemberGrade.BENJAMIN,
        age: null,
        label: "Non calculé",
        explanation: "Saisir une date de naissance"
      };
    }
    const birth = new Date(birthdate);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
      age--;
    }

    if (age >= 15) {
      return {
        grade: MemberGrade.MENEUR,
        age,
        label: "Meneur",
        explanation: `Foulard Blanc bordé d'Orange  (15 ans et plus).`
      };
    } else if (age >= 12) {
      return {
        grade: MemberGrade.AINE,
        age,
        label: "Aîné",
        explanation: `Foulard Orange bordé de Blanc  (12 à 15 ans).`
      };
    } else if (age >= 9) {
      return {
        grade: MemberGrade.CADET,
        age,
        label: "Cadet",
        explanation: `Foulard Vert bordé de Blanc  (9 à 12 ans).`
      };
    } else {
      return {
        grade: MemberGrade.BENJAMIN,
        age,
        label: "Benjamin",
        explanation: age < 6
          ? `(${age} ans) • Trop jeune (sera accueilli comme sympathisant).`
          : `Foulard Bleu bordé de Blanc  (6 à 9 ans).`
      };
    }
  };

  const currentCalculation = getGradeFromBirthdate(dateNaissance);

  // Black high-contrast QR Code generated from the exact live URL of this form
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&color=000000&bgColor=ffffff&data=${encodeURIComponent(currentUrl)}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentUrl);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleWhatsAppShare = () => {
    const textMsg = `Bonjour ! Voici le lien direct pour remplir le formulaire d'inscription en ligne des Cœurs Vaillants / Âmes Vaillantes de la section Saint Jean-Paul II : ${currentUrl}`;
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(textMsg)}`;
    window.open(waUrl, "_blank");
  };

  const handleWebShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Inscription SJP2",
          text: "Bulletin d'Adhésion Numérique CV-AV Saint Jean-Paul II",
          url: currentUrl,
        });
      } catch (err) {
        handleCopyLink();
      }
    } else {
      handleCopyLink();
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom || !prenoms || !dateNaissance || !parentTelephone) {
      alert("Veuillez remplir les informations obligatoires de l'enfant et des parents.");
      return;
    }

    const calculatedResult = getGradeFromBirthdate(dateNaissance);
    const targetGrade = calculatedResult.grade;

    const generatedId = `CVAV-${Math.floor(10000 + Math.random() * 90000)}`;
    const randomAvatarIdx = Math.floor(1 + Math.random() * 4);
    const avatarSelection = [
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80"
    ];

    const currentYearStr = new Date().getFullYear().toString();

    const newMember: Member = {
      id: generatedId,
      nom: nom.toUpperCase().trim(),
      prenoms: prenoms.trim(),
      genre,
      dateNaissance,
      lieuNaissance: lieuNaissance.trim() || "Abidjan",
      lieuHabitation: lieuHabitation.trim() || parentHabitation,
      anneeCatechese,
      baptise,
      confirme,
      maladieParticuliere,
      groupeSanguin,
      allergie,
      parentType,
      parentNom: parentNom.toUpperCase().trim(),
      parentPrenoms: parentPrenoms.trim(),
      parentHabitation: parentHabitation.trim(),
      parentProfession: parentProfession.trim(),
      parentTelephone: parentTelephone.trim(),
      parentWhatsApp: parentWhatsApp.trim() || parentTelephone.trim(),
      dateAdhesion: new Date().toISOString().split('T')[0],
      grade: targetGrade,
      anneeAdhesion: currentYearStr,
      section: "Saint Jean-Paul II",
      doyenne: "Mgr Blaise Anoh",
      numeroUrgence: parentTelephone.trim(),
      status: "En attente",
      photoUrl: childPhoto || avatarSelection[randomAvatarIdx - 1],
      absences: [],
      sanctions: [],
      presences: {},
      evolution: [
        { grade: targetGrade, annee: currentYearStr, formateur: "Administrateur Section" }
      ]
    };

    onRegisterMember(newMember);
    setCreatedMember(newMember);

    // Réinitialise l'étape de paiement pour la nouvelle fiche créée
    setRegPaymentStep("idle");
    setRegReference("");

    // Reset fields
    setNom("");
    setPrenoms("");
    setGenre("Garçon");
    setDateNaissance("");
    setLieuNaissance("");
    setLieuHabitation("");
    setParentNom("");
    setParentPrenoms("");
    setParentHabitation("");
    setParentProfession("");
    setParentTelephone("");
    setParentWhatsApp("");
    setChildPhoto("");

    setShowMemberCardId(generatedId);
  };

  const triggerPrintReceipt = () => {
    window.print();
  };

  return (
    <div className="space-y-8 select-none max-w-5xl mx-auto py-6 px-4">

  {/* Header avec badge et titre élégant */}
  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-black/5 pb-6">
    <div className="space-y-1">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-[#1B2E8A] flex items-center justify-center text-white font-black text-sm">
          <Users className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold font-sans text-gray-900 tracking-tight">
            {formMode === "new" ? "Nouvelle inscription" : "Réinscription"}
          </h2>
          <p className="text-[10px] text-gray-400 font-mono uppercase tracking-wider">
            {formMode === "new" ? "Formulaire d'adhésion • Section CV-AV" : "Membre déjà inscrit • Section CV-AV"}
          </p>
        </div>
      </div>
    </div>

    {/* Sélecteur de mode */}
    <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-xl p-1 self-start md:self-center">
      <button
        type="button"
        onClick={() => setFormMode("new")}
        className={`px-4 py-2 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all ${
          formMode === "new"
            ? "bg-[#1B2E8A] text-white shadow-sm"
            : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
        }`}
      >
        Inscription • 5 000F
      </button>
      <button
        type="button"
        onClick={() => setFormMode("renew")}
        className={`flex items-center gap-1.5 px-4 py-2 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all ${
          formMode === "renew"
            ? "bg-[#C62828] text-white shadow-sm"
            : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
        }`}
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Réinscription • 3 000F
      </button>
    </div>
  </div>

  {/* ========================================================================
      MODE : NOUVELLE INSCRIPTION
      ======================================================================== */}
  {formMode === "new" && (
  <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6 md:p-10">
    <form onSubmit={handleRegister} className="space-y-10">

      {/* SECTION 1: ENFANT */}
      <div className="space-y-6">
        <div className="flex items-center gap-4 border-b border-gray-100 pb-3">
          <div className="w-8 h-8 bg-[#1B2E8A]/10 rounded-lg flex items-center justify-center">
            <span className="text-[10px] font-black text-[#1B2E8A]">01</span>
          </div>
          <div>
            <h4 className="font-bold text-sm text-gray-900">Renseignements de l'enfant</h4>
            <p className="text-[10px] text-gray-400 font-bold">Identité et informations personnelles</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
              Nom de famille <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Ex: ADOU"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl hover:bg-white hover:border-[#1B2E8A]/30 focus:bg-white focus:border-[#1B2E8A] focus:outline-none transition-all duration-200 font-medium uppercase text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
              Prénoms <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Ex: ANGE NOËL"
              value={prenoms}
              onChange={(e) => setPrenoms(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl hover:bg-white hover:border-[#1B2E8A]/30 focus:bg-white focus:border-[#1B2E8A] focus:outline-none transition-all duration-200 font-medium text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
              Sexe <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              {["Garçon", "Fille"].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenre(g as any)}
                  className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider rounded-xl transition-all duration-200 ${
                    genre === g
                      ? "bg-[#1B2E8A] text-white shadow-md shadow-[#1B2E8A]/20"
                      : "bg-gray-50/50 text-gray-500 border border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
              Date de naissance <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              value={dateNaissance}
              onChange={(e) => setDateNaissance(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50/50 border border-gray-200 rounded-xl hover:bg-white hover:border-[#1B2E8A]/30 focus:bg-white focus:border-[#1B2E8A] focus:outline-none transition-all duration-200 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
              Lieu de naissance
            </label>
            <input
              type="text"
              placeholder="Ex: Abidjan, Cocody"
              value={lieuNaissance}
              onChange={(e) => setLieuNaissance(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl hover:bg-white hover:border-[#1B2E8A]/30 focus:bg-white focus:border-[#1B2E8A] focus:outline-none transition-all duration-200 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
              Quartier d'habitation
            </label>
            <input
              type="text"
              placeholder="Ex: Angré 8ème Tranche"
              value={lieuHabitation}
              onChange={(e) => setLieuHabitation(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl hover:bg-white hover:border-[#1B2E8A]/30 focus:bg-white focus:border-[#1B2E8A] focus:outline-none transition-all duration-200 text-sm"
            />
          </div>
        </div>

        {/* Grade Auto-Calculé - Version améliorée */}
        {dateNaissance && (
          <div className="relative overflow-hidden bg-[#00ACED] rounded-xl p-5 text-white">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full blur-2xl"></div>

            <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/20">
                  <span className="text-2xl font-black">{currentCalculation.grade.substring(0, 2).toUpperCase()}</span>
                </div>
                <div>
                  <p className="text-[10px] text-white/70 font-mono uppercase tracking-wider">Grade </p>
                  <h5 className="text-xl font-bold font-sans">{currentCalculation.label}</h5>
                  <p className="text-sm text-white/80">{currentCalculation.explanation}</p>
                </div>
              </div>
              <div className="flex items-center gap-4 bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 border border-white/20">
                <span className="text-[10px] text-white/70 font-mono uppercase">Âge</span>
                <span className="text-2xl font-black">{currentCalculation.age} ans</span>
              </div>
            </div>
          </div>
        )}

        {/* Sacrements */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-50/50 rounded-xl p-4 border border-gray-100">
          <label className="flex items-center gap-3 cursor-pointer hover:bg-white/50 p-2 rounded-lg transition-all">
            <input
              type="checkbox"
              checked={baptise}
              onChange={(e) => setBaptise(e.target.checked)}
              className="w-5 h-5 rounded border-gray-300 text-[#1B2E8A] focus:ring-0 focus:ring-offset-0 accent-[#1B2E8A]"
            />
            <div>
              <span className="text-sm font-semibold text-gray-700">Baptisé(e)</span>
              <p className="text-[10px] text-gray-400">A reçu le sacrement de baptême</p>
            </div>
          </label>

          <label className="flex items-center gap-3 cursor-pointer hover:bg-white/50 p-2 rounded-lg transition-all">
            <input
              type="checkbox"
              checked={confirme}
              onChange={(e) => setConfirme(e.target.checked)}
              className="w-5 h-5 rounded border-gray-300 text-[#1B2E8A] focus:ring-0 focus:ring-offset-0 accent-[#1B2E8A]"
            />
            <div>
              <span className="text-sm font-semibold text-gray-700">Confirmé(e)</span>
              <p className="text-[10px] text-gray-400">A reçu le sacrement de confirmation</p>
            </div>
          </label>
        </div>
      </div>

      {/* SECTION 2: PARENTS */}
      <div className="space-y-6">
        <div className="flex items-center gap-4 border-b border-gray-100 pb-3">
          <div className="w-8 h-8 bg-[#C62828]/10 rounded-lg flex items-center justify-center">
            <span className="text-[10px] font-black text-[#C62828]">02</span>
          </div>
          <div>
            <h4 className="font-bold text-sm text-gray-900">Responsables légaux</h4>
            <p className="text-[10px] text-gray-400 font-mono">Informations des parents ou tuteurs</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
              Lien de parenté
            </label>
            <div className="flex gap-1 bg-gray-50/50 p-1 rounded-xl border border-gray-200">
              {["Père", "Mère", "Tuteur"].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setParentType(type as any)}
                  className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all duration-200 ${
                    parentType === type
                      ? "bg-[#1B2E8A] text-white shadow-sm"
                      : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
              Nom du parent <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Ex: ADOU"
              value={parentNom}
              onChange={(e) => setParentNom(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl hover:bg-white hover:border-[#1B2E8A]/30 focus:bg-white focus:border-[#1B2E8A] focus:outline-none transition-all duration-200 font-medium uppercase text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
              Prénoms du parent <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Auguste"
              value={parentPrenoms}
              onChange={(e) => setParentPrenoms(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl hover:bg-white hover:border-[#1B2E8A]/30 focus:bg-white focus:border-[#1B2E8A] focus:outline-none transition-all duration-200 font-medium text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
              Résidence du parent
            </label>
            <input
              type="text"
              placeholder="Ex: Angré 8ème Tranche"
              value={parentHabitation}
              onChange={(e) => setParentHabitation(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl hover:bg-white hover:border-[#1B2E8A]/30 focus:bg-white focus:border-[#1B2E8A] focus:outline-none transition-all duration-200 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
              Profession
            </label>
            <input
              type="text"
              placeholder="Ex: Enseignant, Ingénieur..."
              value={parentProfession}
              onChange={(e) => setParentProfession(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl hover:bg-white hover:border-[#1B2E8A]/30 focus:bg-white focus:border-[#1B2E8A] focus:outline-none transition-all duration-200 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
              Téléphone <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="tel"
                required
                placeholder="+225 07 00 00 00 00"
                value={parentTelephone}
                onChange={(e) => setParentTelephone(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl hover:bg-white hover:border-[#1B2E8A]/30 focus:bg-white focus:border-[#1B2E8A] focus:outline-none transition-all duration-200 font-mono text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
              WhatsApp
            </label>
            <div className="relative">
              <MessageSquare className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500" />
              <input
                type="tel"
                placeholder="+225 07 00 00 00 00"
                value={parentWhatsApp}
                onChange={(e) => setParentWhatsApp(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl hover:bg-white hover:border-[#1B2E8A]/30 focus:bg-white focus:border-[#1B2E8A] focus:outline-none transition-all duration-200 font-mono text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* SUBMIT */}
      <div className="pt-6 border-t border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-4">
        <p className="text-[10px] text-gray-400 font-mono">
          Tous les champs marqués d'un <span className="text-red-500">*</span> sont obligatoires • Frais d'inscription : 5 000 FCFA (à payer par Wave à la fin)
        </p>
        <button
          type="submit"
          className="group px-8 py-3.5 bg-[#1B2E8A] hover:bg-[#C62828] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all duration-300 flex items-center gap-3 shadow-md shadow-[#1B2E8A]/20 hover:shadow-lg hover:shadow-[#C62828]/20 hover:scale-[1.02]"
        >
          <span>Enregistrer l'adhésion</span>
          <span className="group-hover:translate-x-1 transition-transform">→</span>
        </button>
      </div>
        </form>
      </div>
  )}

  {/* ========================================================================
      MODE : RÉINSCRIPTION (membre déjà inscrit)
      ======================================================================== */}
  {formMode === "renew" && (
  <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6 md:p-10 space-y-6">
    <div className="flex items-center gap-4 border-b border-gray-100 pb-3">
      <div className="w-8 h-8 bg-[#C62828]/10 rounded-lg flex items-center justify-center">
        <RefreshCw className="w-4 h-4 text-[#C62828]" />
      </div>
      <div>
        <h4 className="font-bold text-sm text-gray-900">Réinscription d'un membre existant</h4>
        <p className="text-[10px] text-gray-400 font-bold">Frais de réinscription : 3 000 FCFA • Paiement par Wave</p>
      </div>
    </div>

    {renewNotice && (
      <div className="p-3 bg-green-50 border border-green-200 text-green-800 text-xs font-semibold rounded-xl flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
        {renewNotice}
      </div>
    )}

    {!selectedRenewMember ? (
      <div className="space-y-3">
        <label className="block text-[10px] font-bold text-gray-600 uppercase tracking-wider">
          Rechercher le membre (nom, prénom ou ID)
        </label>
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Ex: ADOU ou CVAV-12345"
            value={renewSearchQuery}
            onChange={(e) => setRenewSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl hover:bg-white hover:border-[#1B2E8A]/30 focus:bg-white focus:border-[#1B2E8A] focus:outline-none transition-all duration-200 text-sm"
          />
        </div>

        {renewSearchQuery.trim() && (
          <div className="border border-gray-100 rounded-xl divide-y divide-gray-100 overflow-hidden">
            {filteredRenewMembers.length === 0 ? (
              <p className="text-center py-6 text-gray-400 text-xs">Aucun membre trouvé.</p>
            ) : (
              filteredRenewMembers.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedRenewMember(m);
                    setRenewSearchQuery("");
                  }}
                  className="w-full flex items-center justify-between gap-3 p-3 hover:bg-gray-50 text-left transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                      <img src={m.photoUrl} alt={m.nom} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold uppercase text-xs text-gray-900 truncate">{m.nom} {m.prenoms}</p>
                      <p className="text-[10px] text-gray-500 font-mono">{m.id} • {m.grade}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-300 shrink-0" />
                </button>
              ))
            )}
          </div>
        )}

        {members.length === 0 && (
          <p className="text-[10px] text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            La liste des membres n'est pas encore branchée sur ce module (prop <code>members</code> vide).
          </p>
        )}
      </div>
    ) : (
      <div className="space-y-5">
        {/* Membre sélectionné */}
        <div className="flex items-center justify-between bg-gray-50 rounded-xl p-4 border border-gray-100">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
              <img src={selectedRenewMember.photoUrl} alt={selectedRenewMember.nom} className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <p className="font-bold uppercase text-sm text-gray-900 truncate">
                {selectedRenewMember.nom} {selectedRenewMember.prenoms}
              </p>
              <p className="text-[10px] text-gray-500 font-mono">
                {selectedRenewMember.id} • {selectedRenewMember.grade}
              </p>
            </div>
          </div>
          {renewPaymentStep === "idle" && (
            <button
              type="button"
              onClick={() => setSelectedRenewMember(null)}
              className="p-1.5 bg-white hover:bg-gray-100 border border-gray-200 rounded-lg transition-all shrink-0"
            >
              <X className="w-4 h-4 text-gray-500" />
            </button>
          )}
        </div>

        {renewPaymentStep === "idle" && (
          <div className="relative overflow-hidden bg-[#00ACED] rounded-xl p-5 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl"></div>
            <div className="relative">
              <p className="text-[10px] text-white/70 font-mono uppercase tracking-wider">Montant à payer</p>
              <p className="text-2xl font-black">3 000 FCFA</p>
            </div>
            <button
              type="button"
              onClick={() => {
                const ref = `REINSC-${selectedRenewMember.id}-${Date.now()}`;
                setRenewReference(ref);
                openWavePayment(FRAIS_REINSCRIPTION, ref, "reinscription");
              }}
              className="relative px-6 py-3 bg-white text-[#00ACED] font-bold text-xs uppercase tracking-wider rounded-xl hover:scale-[1.02] transition-all shadow-md"
            >
              Payer par Wave
            </button>
          </div>
        )}

        {renewPaymentStep === "awaiting" && (
          <div className="text-center py-6 px-4 space-y-3 border-2 border-dashed border-gray-200 rounded-xl">
            <div className="w-10 h-10 border-4 border-[#1B2E8A] border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs text-gray-500">Paiement en cours sur Wave... reviens ici une fois le paiement terminé.</p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setRenewPaymentStep("confirm")}
                className="text-xs font-bold text-[#1B2E8A] underline"
              >
                J'ai terminé le paiement
              </button>
              <button
                type="button"
                onClick={handleCancelRenewPayment}
                className="text-xs font-bold text-gray-400 underline"
              >
                Annuler
              </button>
            </div>
          </div>
        )}

        {renewPaymentStep === "confirm" && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
            <p className="text-xs text-amber-700">
              Confirmes-tu avoir effectué le paiement de <span className="font-bold">3 000 FCFA</span> sur Wave pour {selectedRenewMember.prenoms} ?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleConfirmRenewPayment}
                className="flex-1 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                Oui, paiement effectué
              </button>
              <button
                type="button"
                onClick={handleCancelRenewPayment}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-bold"
              >
                Annuler
              </button>
            </div>
          </div>
        )}
      </div>
    )}
  </div>
  )}

 {/* MODAL DE PARTAGE QR CODE - VERSION AMÉLIORÉE */}
<AnimatePresence>
  {qrModalOpen && (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
      >

        {/* Header avec dégradé */}
        <div className="relative bg-[#00ACED] p-6 text-center overflow-hidden">
          <div className="absolute top-[-50%] right-[-50%] w-full h-full bg-white/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-[-50%] left-[-50%] w-full h-full bg-white/5 rounded-full blur-3xl"></div>

          <button
            onClick={() => setQrModalOpen(false)}
            className="absolute right-4 top-4 p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all backdrop-blur-sm border border-white/10"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative">
            <div className="w-14 h-14 mx-auto bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mb-3 border-2 border-white/30">
              <QrCode className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-white font-bold text-xl font-sans tracking-tight">
              Inscription mobile
            </h3>
            <p className="text-white/80 text-sm mt-1 font-light">
              Scannez le QR code pour accéder au formulaire
            </p>
          </div>
        </div>

        {/* Contenu principal */}
        <div className="p-6 space-y-6">

          {/* QR Code avec cadre élégant */}
          <div className="relative max-w-[200px] mx-auto">
            <div className="absolute inset-0 bg-gradient-to-r from-[#1B2E8A]/5 to-[#00ACED]/5 rounded-xl blur-xl"></div>
            <div className="relative bg-white rounded-xl border-2 border-gray-100 p-3 shadow-sm">
              <img
                referrerPolicy="no-referrer"
                src={qrCodeUrl}
                alt="QR Code d'inscription"
                className="w-full h-full object-contain"
              />
            </div>
            <p className="text-[9px] text-gray-400 text-center mt-2 font-mono uppercase tracking-wider">
              Scannez avec l'appareil photo
            </p>
          </div>

          {/* URL et options de partage */}
          <div className="space-y-3">

            {/* Lien URL */}
            <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-[8px] text-gray-400 font-bold uppercase tracking-wider">
                    Lien direct
                  </p>
                  <p className="text-xs text-gray-700 font-mono truncate">
                    {currentUrl}
                  </p>
                </div>
                <button
                  onClick={handleCopyLink}
                  className="p-2 bg-white hover:bg-[#1B2E8A] hover:text-white text-gray-600 rounded-lg transition-all border border-gray-200 hover:border-[#1B2E8A] shrink-0 group"
                  title="Copier le lien"
                >
                  {linkCopied ? (
                    <Check className="w-4 h-4 text-emerald-500 group-hover:text-white" />
                  ) : (
                    <Copy className="w-4 h-4 group-hover:text-white" />
                  )}
                </button>
              </div>
              {linkCopied && (
                <p className="text-[10px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  Lien copié !
                </p>
              )}
            </div>

            {/* Boutons de partage - Design amélioré */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleWhatsAppShare}
                className="group flex items-center justify-center gap-2 py-3 px-4 bg-[#25D366] hover:bg-[#128C7E] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm hover:shadow-md hover:scale-[1.02]"
              >
                <MessageSquare className="w-4 h-4" />
                WhatsApp
              </button>

              <button
                onClick={handleWebShare}
                className="group flex items-center justify-center gap-2 py-3 px-4 bg-gray-100 hover:bg-[#1B2E8A] text-gray-600 hover:text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all hover:shadow-md hover:scale-[1.02]"
              >
                <Share2 className="w-4 h-4" />
                Partager
              </button>
            </div>

          </div>

          {/* Footer */}
          <div className="text-center pt-2 border-t border-gray-100">
            <p className="text-[9px] text-gray-400 font-mono uppercase tracking-widest">
              Paroisse Saint Jean-Paul II • CV-AV
            </p>
          </div>

        </div>
      </motion.div>
    </div>
  )}
</AnimatePresence>

      {/* Success Modal showing completed Member Registration Card */}
    {/* Success Modal showing completed Member Registration Card */}
<AnimatePresence>
  {showMemberCardId && createdMember && (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -20, scale: 0.95 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="bg-white rounded-2xl max-w-md w-full p-0 shadow-2xl overflow-hidden"
      >

        {/* Header avec dégradé et effet de brillance */}
        <div className="relative bg-[#00ACED] p-6 text-center overflow-hidden">
          <div className="absolute top-[-50%] right-[-50%] w-full h-full bg-white/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-[-50%] left-[-50%] w-full h-full bg-white/5 rounded-full blur-3xl"></div>

          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="w-16 h-16 mx-auto bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mb-3 border-2 border-white/30"
          >
            <Check className="w-8 h-8 text-white" />
          </motion.div>

          <h3 className="text-white font-bold text-xl font-sans tracking-tight">
            Inscription validée ! 🎉
          </h3>
          <p className="text-white/80 text-sm mt-1 font-light">
            La fiche de {createdMember.prenoms} a été enregistrée
          </p>
        </div>

        {/* Carte Membre Élégante */}
        <div className="p-6 space-y-5">

          {/* Badge d'identification */}
          <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-2.5 border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#00ACED] flex items-center justify-center text-white font-bold text-sm">
                {createdMember.nom.charAt(0)}
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-900 uppercase leading-tight">
                  {createdMember.nom} {createdMember.prenoms}
                </p>
                <p className="text-[10px] text-gray-500 font-mono">
                  ID: {createdMember.id}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 bg-amber-100 text-amber-700 text-[10px] font-bold rounded-lg uppercase tracking-wider">
              En attente
            </span>
          </div>

          {/* Informations détaillées */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
              <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Grade</p>
              <p className="text-sm font-bold text-[#1B2E8A] mt-0.5">{createdMember.grade}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
              <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Sexe</p>
              <p className="text-sm font-bold text-gray-700 mt-0.5">{createdMember.genre}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
              <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Quartier</p>
              <p className="text-sm font-bold text-gray-700 mt-0.5 truncate">{createdMember.lieuHabitation}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
              <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Urgence</p>
              <p className="text-sm font-bold text-gray-700 mt-0.5 font-mono">{createdMember.numeroUrgence}</p>
            </div>
          </div>

          {/* Informations parentales */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-3 border border-blue-100">
            <p className="text-[9px] text-blue-600 font-bold uppercase tracking-wider flex items-center gap-1">
              <Users className="w-3 h-3" />
              Contact parent
            </p>
            <div className="flex items-center justify-between mt-1">
              <div>
                <p className="text-xs font-semibold text-gray-800">
                  {createdMember.parentType}. {createdMember.parentNom} {createdMember.parentPrenoms}
                </p>
                <p className="text-[10px] text-gray-500 font-mono">{createdMember.parentTelephone}</p>
              </div>
              {createdMember.parentWhatsApp && (
                <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-lg">
                  WhatsApp ✓
                </span>
              )}
            </div>
          </div>

          {/* Note d'information */}
          <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3">
            <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
            <p className="text-[10px] text-amber-700 leading-relaxed">
              <span className="font-bold">Statut :</span> En attente de validation.
              Présentez cette fiche au bureau des formateurs pour finaliser l'inscription.
            </p>
          </div>

          {/* Paiement des frais d'inscription (5 000 FCFA) */}
          <div className="border-t border-gray-100 pt-4">
            {regPaymentStep === "idle" && (
              <button
                type="button"
                onClick={() => {
                  const ref = `INSC-${createdMember.id}-${Date.now()}`;
                  setRegReference(ref);
                  openWavePayment(FRAIS_INSCRIPTION, ref, "inscription");
                }}
                className="w-full py-3 px-4 bg-[#1B2E8A] hover:bg-[#C62828] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center justify-center gap-2"
              >
                Payer les frais d'inscription — 5 000 FCFA (Wave)
              </button>
            )}

            {regPaymentStep === "awaiting" && (
              <div className="text-center py-4 space-y-2 border-2 border-dashed border-gray-200 rounded-xl">
                <div className="w-8 h-8 border-4 border-[#1B2E8A] border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="text-[11px] text-gray-500">Paiement en cours sur Wave...</p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setRegPaymentStep("confirm")}
                    className="text-[11px] font-bold text-[#1B2E8A] underline"
                  >
                    J'ai terminé le paiement
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelRegistrationPayment}
                    className="text-[11px] font-bold text-gray-400 underline"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            )}

            {regPaymentStep === "confirm" && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2">
                <p className="text-[11px] text-amber-700">Confirmes-tu le paiement de 5 000 FCFA sur Wave ?</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmRegistrationPayment}
                    className="flex-1 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Paiement confirmé
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelRegistrationPayment}
                    className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-[11px] font-bold"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            )}

            {regPaymentStep === "done" && (
              <p className="text-center text-xs font-bold text-green-600 flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Paiement enregistré, merci !
              </p>
            )}
          </div>

        </div>

        {/* Actions */}
        <div className="p-6 pt-0 flex flex-col sm:flex-row gap-3">
          <button
            onClick={triggerPrintReceipt}
            className="flex-1 py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 border border-gray-200"
          >
            <Printer className="w-4 h-4" />
            Imprimer
          </button>
          <button
            onClick={() => {
              setShowMemberCardId(null);
              setRegPaymentStep("idle");
              setRegReference("");
            }}
            className="flex-1 py-3 px-4 bg-[#00ACED] hover:shadow-lg hover:scale-[1.02] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all duration-300"
          >
            Fermer
          </button>
        </div>

      </motion.div>
    </div>
  )}
</AnimatePresence>
    </div>
  );
}