/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Member, MemberGrade, NewsArticle, ParishEvent, GalleryItem, Activity } from "./types";

export const OFFICIAL_PRAYER = `Seigneur Jésus, qui aime tant les CV-AV,
bénis tous nos frères et sœurs d’Afrique et du monde entier.
Donne-nous la grâce d’avoir toujours le sourire
et de n’avoir jamais peur de faire un sacrifice.
Apprends-nous à faire de notre vie, quelque chose de beau avec les autres.
Donne-nous le courage de ne jamais rien te refuser
Et de faire ta volonté.
Aide-nous à faire le bonheur de tous ceux qui nous entourent
Et à passer notre vie à aimer les autres.
Sainte Vierge Marie, douce maman des CV-AV,
Garde notre cœur bien pur
Et fidèle à Jésus, ton Fils.

Amen.`;

export const OFFICIAL_HYMN = {
  title: "Notre Hymne CV-AV",
  stanzas: [
    {
      number: 1,
      lines: [
        "Debout l'avenir nous appelle,",
        "Nous ferons fleurir la paix.",
        "Nous sommes la sève nouvelle,",
        "Dans un monde qui renaît."
      ]
    },
    {
      number: 2,
      lines: [
        "Marchons sans faiblir sur la route,",
        "Du devoir qui nous attend.",
        "Portons à nos frères qui doutent",
        "L'espérance du printemps."
      ]
    },
    {
      number: 3,
      lines: [
        "Demain notre joie sur le monde",
        "Brillera comme un matin.",
        "Les peuples feront une ronde,",
        "En chantant avec entrain."
      ]
    }
  ],
  chorus: [
    "Tous unis c'est notre devise,",
    "Dans les beaux jours ou dans la nuit,",
    "Pas de haine qui paralyse,",
    "Unis toujours, amis."
  ]
};

export const OFFICIAL_CHANTS = [
  {
    title: "Chant des Cœurs Vaillants (Garçons)",
    lyrics: `Ohé les gars, chantons en chœur !
C'est nous les petits gars d'Afrique;
Ecoutez nos joyeuses chansons!
L'avenir sera magnifique,
Car nous sommes les Coeurs Vaillants!`
  },
  {
    title: "Chant des Âmes Vaillantes (Filles)",
    lyrics: `Ohé les gos, chantons en chœur !
C'est nous les petites dames d'Afrique;
Ecoutez nos joyeuses chansons!
L'avenir sera magnifique,
Car nous sommes les Âmes Vaillantes!`
  }
];

export const OFFICIAL_COUTUMES = [
  { question: "Notre loi ?", answer: "C'est de nous aimer les uns les autres comme le CHRIST nous a aimé." },
  { question: "Notre signe ?", answer: "C'est le signe de la croix au nom du Père, du Fils et du Saint Esprit." },
  { question: "Notre salut ?", answer: "Tous unis ; Tous frère." },
  { question: "Notre devise ?", answer: "A Cœur Vaillant... rien d'impossible, joie, vaillance, charité." },
  { question: "Les choses dures ?", answer: "Ça nous plaît !" },
  { question: "Le sourire ?", answer: "Toujours !" },
  { question: "Qui sommes-nous ?", answer: "Des enfants de Dieu." },
  { question: "Que faisons-nous ensemble ?", answer: "Nous bâtissons un monde où l’on s’aime." },
  { question: "Qui est notre chef ?", answer: "Le CHRIST." }
];

export const OFFICIAL_PRINCIPLES = [
  "Le CV-AV a toujours le sourire",
  "Le CV-AV est propre et soigneux",
  "Le CV-AV obéit vite et bien",
  "Le CV-AV est aimable et poli",
  "Le CV-AV est ardent au travail comme au jeu",
  "Le CV-AV met sa joie à rendre service",
  "Le CV-AV n’a pas peur de faire un sacrifice",
  "Le CV-AV a le regard franc et le cœur pur",
  "Le CV-AV fait bien tout ce qu’il fait",
  "Le CV-AV agit en chrétien partout et toujours."
];

export const INITIAL_MEMBERS: Member[] = [
  {
    id: "CVAV-72049",
    nom: "KOUASSI",
    prenoms: "Jean-Eudes Kouamé",
    genre: "Garçon",
    dateNaissance: "2015-04-12",
    lieuNaissance: "Abidjan, Cocody",
    lieuHabitation: "Angré 8ème Tranche, Cité CNPS",
    anneeCatechese: "2ème Année Communion",
    baptise: true,
    confirme: false,
    maladieParticuliere: "Aucune",
    groupeSanguin: "O+",
    allergie: "Poussière",
    
    parentType: "Père",
    parentNom: "KOUASSI",
    parentPrenoms: "Augustin Koffi",
    parentHabitation: "Angré 8ème Tranche, Cité CNPS",
    parentProfession: "Ingénieur Informaticien",
    parentTelephone: "+225 07 48 92 10 32",
    parentWhatsApp: "+225 07 48 92 10 32",
    
    dateAdhesion: "2023-10-05",
    grade: MemberGrade.CADET,
    anneeAdhesion: "2023",
    section: "Saint Jean-Paul II",
    doyenne: "Mgr Blaise Anoh",
    numeroUrgence: "+225 05 66 12 40 55",
    status: "Actif",
    photoUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80",
    
    absences: [
      { id: "abs-1", date: "2026-02-14", reason: "Fête de famille hors d'Abidjan", signedParent: true, signedRespo: true }
    ],
    sanctions: [],
    presences: {
      "JAN": [true, true, false, true, true],
      "FEV": [true, false, true, true],
      "MARS": [true, true, true, true],
      "AVRIL": [true, true, false, true],
      "MAI": [true, true, true, true, true],
      "JUIN": [true, true, true, false]
    },
    evolution: [
      { grade: MemberGrade.BENJAMIN, annee: "2023", formateur: "A.C. Marc-Aurèle", note: "Très bon esprit de participation" },
      { grade: MemberGrade.CADET, annee: "2025", formateur: "A.P. Dominique", note: "Passage mérité, enfant enthousiaste" }
    ]
  }
];

export const INITIAL_NEWS: NewsArticle[] = [
  {
    id: "news-1",
    title: "Grande Rentrée Pastorale 2026-2027",
    summary: "Le coup d'envoi de la rentrée pastorale de notre section CV-AV aura lieu le dimanche 13 septembre 2026 avec une messe solennelle.",
    content: `Chers parents, cœurs vaillants et âmes vaillantes !

Nous vous informons de la reprise effective de nos activités pour la rentrée pastorale de notre section Saint Jean-Paul II d'Angré 8ème tranche.

Au programme :
1. Messe solennelle d'ouverture à 9h00, tous les membres sont priés de porter la tenue officielle CV-AV avec leur foulard de grade respectif.
2. Après la messe, rassemblement au préau pour la répartition des groupes informels et présentation des animateurs de section pour cette nouvelle année.
3. Ouverture officielle du guichet d'inscriptions physiques et d'achat des carnets de correspondance pour les nouveaux inscrits.

Les réinscriptions en ligne sont d'ores et déjà disponibles sur notre portail digital officiel. Veuillez générer votre fiche membre et procéder à sa mise à jour. Nous attendons de nombreux enfants pour bâtir ensemble un monde où l'on s'aime !`,
    category: "Réunion",
    date: "2026-06-20",
    photoUrl: "https://images.unsplash.com/photo-1472289065668-ce650ac443d2?w=800&auto=format&fit=crop&q=80",
    author: "A.P. Dominique"
  },

];

export const INITIAL_PARISH_EVENTS: ParishEvent[] = [
  {
    id: "parish-1",
    title: "Dates importantes pour les Sacrements 2026",
    category: "Annonces paroissiales",
    date: "2026-06-25",
    description: "Le bureau de la catéchèse de la Paroisse Saint Jean-Paul II informe que les baptêmes d'enfants d'âge scolaire auront lieu le samedi 22 août 2026, et les Premières Communions le dimanche 23 août 2026. Uniforme blanche exigée pour tous les confirmants et communiants.",
    year: 2026
  },
 
];

export const INITIAL_GALLERY: GalleryItem[] = [
  { id: "gal-1", url: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&auto=format&fit=crop&q=80", title: "Rassemblement Matinal & Prière", category: "Réunion", year: "2026" },
 ];

export const INITIAL_ACTIVITIES: Activity[] = [
  {
    id: "act-1",
    title: "Messe de Rentrée & Séance d'Inscriptions",
    description: "Célébration d'ouverture et validation des inscriptions en ligne pour la nouvelle saison 2026-2027.",
    date: "2026-09-13",
    location: "Préau paroissial, St Jean-Paul II",
    isOpen: true,
    maxParticipants: 100,
    participantsCount: 52,
    participantIds: ["CVAV-72049", "CVAV-41804", "CVAV-12903"]
  },
  
];
