import { Member, MemberGrade } from "../types";

const FORMATION = "Formation Meneur";

export function calculerAge(dateNaissance: string): number | null {
  const n = new Date(dateNaissance);
  if (isNaN(n.getTime())) return null;
  const t = new Date();
  let age = t.getFullYear() - n.getFullYear();
  const m = t.getMonth() - n.getMonth();
  if (m < 0 || (m === 0 && t.getDate() < n.getDate())) age--;
  return age;
}

// L'âge ne donne jamais plus que Aîné
export function gradeSelonAge(age: number): MemberGrade {
  if (age >= 12) return MemberGrade.AINE;
  if (age >= 9) return MemberGrade.CADET;
  return MemberGrade.BENJAMIN;
}

export function gradeActuel(m: Member): MemberGrade {
  if (m.grade === MemberGrade.AA || m.grade === MemberGrade.AC) return m.grade;
  if (m.grade === MemberGrade.MENEUR) {
    const ev = (m.evolution || []).filter(e => e.grade === MemberGrade.MENEUR);
    const forme = ev.some(e => e.formateur === FORMATION);
    // Ancien "Meneur" attribué automatiquement à l'inscription (15 ans et +)
    const automatique = ev.some(e => e.formateur === "Administrateur Section");
    if (forme || !automatique) return m.grade;
  }
  const age = calculerAge(m.dateNaissance);
  return age === null ? m.grade : gradeSelonAge(age);
}

// Choix fait par l'administrateur ("AUTO" = selon l'âge)
export function changerGrade(m: Member, choix: MemberGrade | "AUTO"): Member {
  const evolution = (m.evolution || []).filter(e => e.grade !== MemberGrade.MENEUR);
  if (choix === "AUTO") {
    const age = calculerAge(m.dateNaissance);
    return { ...m, evolution, grade: age === null ? MemberGrade.BENJAMIN : gradeSelonAge(age) };
  }
  if (choix === MemberGrade.MENEUR) {
    const entree = { grade: choix, annee: new Date().getFullYear().toString(), formateur: FORMATION };
    return { ...m, grade: choix, evolution: [...evolution, entree] };
  }
  return { ...m, grade: choix };
}