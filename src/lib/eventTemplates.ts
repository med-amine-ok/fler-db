/** Letters and emails written for the 2026 season. */
export const TEMPLATE_SEASON = 2026;

const LETTERS: Record<string, string> = {
  'AEC': `Madame, Monsieur,
Nous avons l’honneur de solliciter le sponsoring de votre entreprise pour l’Algerian Engineering Competition (AEC) 2026, un événement national organisé par le VISION & INNOVATION CLUB, prévu pour se tenir en mai 2026.

L’AEC fera son retour en rassemblant des talents en ingénierie, des étudiants, de jeunes diplômés, des chercheurs et des entrepreneurs. La compétition se déroulera dans six (06) wilayas et s’articulera autour de deux phases : des qualifications régionales, suivies d’une finale nationale mettant en lumière les projets les plus innovants.

Le sponsoring de votre entreprise constituerait un partenariat stratégique à forte valeur ajoutée, contribuant à renforcer la portée nationale de l’événement, sa visibilité médiatique, ainsi que son impact sur le développement de l’innovation et de l’entrepreneuriat chez les jeunes talents algériens.`,

  'Polymaze': `Madame, Monsieur,
Nous avons l’honneur de solliciter le sponsoring de votre entreprise pour Polymaze 2026, une prestigieuse compétition de robotique organisée par le VISION & INNOVATION CLUB, prévue entre fin juin et juillet 2026.

Cet événement de deux jours encourage la créativité, la compétition et le travail en équipe en mettant les participants au défi de concevoir des robots autonomes capables de résoudre un labyrinthe, mobilisant ainsi leurs compétences en mécanique, électronique et automatisation.

Le sponsoring de votre entreprise contribuerait significativement à renforcer l’impact et la visibilité de cet événement, tout en soutenant la promotion de l’innovation technologique auprès de la jeunesse algérienne.`,

  'Charity': `Madame, Monsieur,
Nous avons l’honneur de solliciter le sponsoring de votre entreprise pour notre événement Charity 2026, l'action sociale et humanitaire phare organisée par le VISION & INNOVATION CLUB.

Chaque année, cette initiative mobilise nos membres et partenaires pour collecter des dons et venir en aide aux familles défavorisées durant la saison hivernale, incarnant ainsi les valeurs de solidarité et d'engagement citoyen du club.

Le parrainage de votre entreprise apportera un soutien matériel et financier précieux à ces familles, tout en valorisant votre engagement sociétal (RSE).`,
};
const EMAILS: Record<string, string> = {
  'AEC': `Bonjour Monsieur,

J’espère que vous allez bien.

Je suis .... étudiante à l’École Nationale Polytechnique d’Alger et chargée des relations extérieures au sein du Vision and Innovation Club.
L’un de nos événements majeurs est l’Algerian Engineering Competition (AEC). AEC est une compétition nationale d’ingénierie organisée simultanément dans plusieurs wilayas du pays. Elle réunit étudiants, jeunes diplômés et passionnés de technologie autour de problématiques réelles proposées par des entreprises. 

Nous souhaitons établir une collaboration avec vous concernant cet événement. N'hésitez pas à nous contacter pour toute information complémentaire.

Cordialement,`,

  'Polymaze': `Bonjour Monsieur,

J’espère que vous allez bien.

Je suis .... étudiante à l’École Nationale Polytechnique d’Alger et chargée des relations extérieures au sein du Vision and Innovation Club.
L’un de nos événements majeurs est Polymaze, une compétition de robotique de référence qui encourage la créativité et le travail d'équipe pour la conception de robots autonomes.

Nous souhaitons établir une collaboration avec vous concernant cet événement.

Cordialement,`,

  'GALA': `Objet:Offre de partenariat - Engineer's Gala 2026
Madame/Monsieur
Je me permets de vous contacter en tant qu'étudiant à l'École National polytechnique
représentant du département des relations extérieures du vision & innovation club (Vic).
.
Nous vous invitons à devenir partenaire de notre 9ème édition de l'Engineers' Gala, qui se
tiendra en octobre 2026. Cet événement rassemblera de nombreux participants, incluant
des étudiants, des ingénieurs diplômés et des professionnels , pour une série de
conférences et de tables rondes visant à encourager le réseautage et les opportunités de
carrière.

Nous serions ravis de vous compter parmi nos partenaires pour cette édition et pensons que
cet événement est une occasion privilégiée pour votre entreprise de rencontrer les talents de
demain et d'augmenter votre visibilité.
Si notre proposition vous intéresse, nous serions heureux de vous transmettre notre
dossier de sponsoring détaillé.
vous remerciant par avance pour l'attention portée à notre demande, je reste à disposition
pour tout complément d'information.

Cordialement,`,

  'STEPS': `Madame, Monsieur,

Dans le cadre de l’organisation de STEPS, qui se tiendra en octobre 2026, nous avons l’honneur de vous contacter afin de vous proposer une collaboration en tant que partenaire de notre événement.

Organisé par le Vision and Innovation Club (ViC), club scientifique de l’École Nationale Polytechnique d’Alger (ENP), STEPS réunira étudiants et professionnels autour des études à l’étranger, de la mobilité internationale, de la formation et de l’orientation professionnelle.

Vous trouverez en pièce jointe notre dossier de sponsoring, présentant l’événement et les différentes possibilités de collaboration.

Nous serions ravis d’échanger avec vous au sujet d’un éventuel partenariat.

Cordialement,

[Nom et Prénom]
[Fonction au sein du club]`,

  'Charity': `Bonjour Monsieur,

J’espère que vous allez bien.

Je suis .... étudiante à l’École Nationale Polytechnique d’Alger et chargée des relations extérieures au sein du Vision and Innovation Club.
L’un de nos événements de fin d'année les plus importants est Charity, notre initiative caritative annuelle d'aide aux plus démunis.

Nous souhaitons établir une collaboration de solidarité avec vous pour soutenir cette cause.

Cordialement,`,
};
/** Letters kept outside the platform. */
const LETTER_NOTES: Record<string, { text: string; url?: string }> = {
  GALA: { text: "This letter is in the club's Google Drive." },
  STEPS: {
    text: "This letter is in the club's Google Drive.",
    url: "https://drive.google.com/drive/u/2/folders/1ftirs_79wcQ_3GJLrutVBSCc3oZqq4xH",
  },
  MasterClass: { text: "This letter has not been written yet." },
};

export const sponsorshipLetter = (
  name: string,
): { text: string; url?: string; ready: boolean } =>
  LETTERS[name]
    ? { text: LETTERS[name], ready: true }
    : LETTER_NOTES[name]
      ? { ...LETTER_NOTES[name], ready: false }
      : {
          ready: true,
          text: `Madame, Monsieur,\n\nDans le cadre de l’organisation de ${name}, nous sollicitons votre soutien en tant que sponsor.\n\nNotre événement vise à encourager l’innovation et à renforcer les liens entre les étudiants et le monde professionnel.\n\nNous restons à votre disposition pour toute information complémentaire.`,
        };

export const outreachEmail = (name: string) =>
  EMAILS[name] ??
  `Bonjour Monsieur,\n\nJ'espère que vous allez bien.\n\nJe suis .... chargée des relations extérieures au sein du Vision and Innovation Club. L'un de nos événements majeurs est ${name}.\n\nNous souhaitons établir une collaboration avec vous concernant cet événement.\n\nCordialement,`;
