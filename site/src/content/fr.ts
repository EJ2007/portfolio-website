import { en } from "./en";
import { translateLinks, translateMedia } from "./translate";
import type { SiteContent } from "./types";

// French, as written in Québec. English is the original: when a fact changes in en.ts, change it here
// too. A no-break space goes before a colon and inside « ». The rules in CONTENT.md about what to claim apply in every language.

const [echo, autoapply, gymTracker] = en.projects;

export const fr: SiteContent = {
  lang: "fr",

  meta: {
    title: "Eunjun Ko",
    description:
      "Je m'appelle Eunjun Ko et je suis en première année de génie logiciel, en programme coop, à McGill.",
    about:
      "Mon enfance en Corée, en Chine et au Canada, mon expérience, mes études et le soccer.",
    projects:
      "ECHØ, Internship AutoApply et Gym Tracker : ce que j'ai créé, comment ça fonctionne et ce qui a été difficile.",
    goals:
      "Mes objectifs de l'année sur un tour du circuit Gilles-Villeneuve, à Montréal, que vous pouvez aussi parcourir au volant.",
    shareImageAlt:
      "Un hanok coréen dans une vallée de montagnes au crépuscule, avec les mots : Hi, I'm EJ.",
  },

  nav: {
    label: "Menu principal",
    home: "Accueil",
    languages: "Autres langues",
    resume: "CV",
    links: [
      { label: "Projets", href: "/projects" },
      { label: "À propos", href: "/about" },
      { label: "Objectifs", href: "/goals" },
      { label: "Contact", href: "/#contact" },
    ],
  },

  home: {
    heading: "Bonjour, je suis EJ.",
    intro:
      "Je m'appelle Eunjun Ko et je suis en première année de génie logiciel, en programme coop, à McGill.",
    status: "À la recherche d'un stage pour l'été 2027.",
    notice:
      "Ce site est encore en construction : certaines informations peuvent être manquantes ou inexactes.",
    story: {
      seeProjects: "Voir les projets",
      seeProject: "Voir le projet",
      learn:
        "J'apprends mieux quand je construis quelque chose que je vais vraiment utiliser",
      journey: {
        text: "En passant par trois écoles secondaires, j'ai souvent dû recommencer à zéro, et j'y ai appris à trouver mes repères rapidement.",
        link: "En savoir plus sur moi",
      },
      soccer: {
        heading: "Une bonne défense gagne des matchs",
        text: "Je joue au soccer de compétition comme défenseur central depuis que je suis jeune, et cela m'a appris à mener depuis l'arrière.",
      },
      goals: {
        heading: "Un tour, une année",
        label: "Sur le circuit Gilles-Villeneuve, à Montréal",
        text: "Chaque drapeau est un de mes objectifs, placé sur le tour selon sa date.",
        link: "Voir mes objectifs",
      },
      contact: "Construisons quelque chose",
    },
  },

  scene: {
    label: "Décor",
    korea: "Corée",
    canada: "Canada",
    replayGate: "Revoir la porte",
  },

  projectList: { heading: "Projets" },

  projectPage: {
    back: "Tous les projets",
    caveat: "À garder en tête",
    builtWith: "Technologies",
    next: "Projet suivant",
  },

  projects: [
    {
      ...echo,
      summary:
        "Votre ordinateur peut entendre vos mains. ECHØ transforme un portable ordinaire en sonar qui lit les gestes de la main, sans caméra ni matériel supplémentaire.",
      date: "Novembre 2026",
      result:
        "Gagnant du volet « Human First » au McGill CodeJam 16, en novembre 2026. Réalisé en 36 heures par une équipe de quatre personnes.",
      pitch: {
        headline: "Votre ordinateur peut entendre vos mains",
        label: "ECHØ, gagnant du volet « Human First » au McGill CodeJam 16",
        text: "ECHØ transforme un portable ordinaire en sonar qui lit les gestes de la main, sans caméra ni matériel supplémentaire. Réalisé en 36 heures par une équipe de quatre personnes.",
        shape: "hand",
      },
      media: translateMedia(echo.media, [
        {
          alt: "Le site web d'ECHØ, avec une fleur dessinée en points blancs à côté des mots : Your laptop can hear your hands.",
          caption: "Le site web d'ECHØ.",
        },
        {
          alt: "Une scène 3D où un patient alité alerte le téléphone d'un soignant par un geste de la main.",
          caption:
            "Care : demander de l'aide sans avoir à atteindre un bouton.",
        },
        {
          alt: "Une scène 3D d'un geste de la main devant un portable qui affiche un site bloqué.",
          caption: "Lock : un site bloqué semble être en panne.",
        },
        {
          alt: "Une scène 3D d'une personne qui se gratte le bras à côté d'un portable, avec le message : Hands down for a moment.",
          caption: "Habit : un rappel en douceur pour arrêter de se gratter.",
        },
      ]),
      sections: [
        {
          heading: "Fonctionnement",
          text: "Le haut-parleur émet un son de 20 kHz que la plupart des adultes n'entendent pas. Une main en mouvement décale la hauteur de l'écho, et un petit réseau de neurones dans le navigateur interprète ce décalage comme un geste, environ 12 fois par seconde. Aucun son n'est conservé.",
        },
        {
          heading: "Trois applications",
          items: [
            "Care : un patient qui ne peut pas atteindre le bouton d'appel alerte un soignant d'un geste de la main.",
            "Lock : une extension Chrome qui fait croire que les sites bloqués sont en panne, jusqu'à ce qu'un parent fasse une série secrète de gestes.",
            "Habit : détecte le grattage, ignore la frappe au clavier et envoie un rappel en douceur.",
          ],
        },
        {
          heading: "Ce que j'ai fait",
          text: "J'ai construit et entraîné la fonction qui détecte le grattage. J'ai aussi travaillé sur le site web, y compris ses scènes 3D, et j'ai aidé l'équipe à s'entendre sur les applications à créer, sur la démo et sur la façon de terminer les tests à temps.",
        },
        {
          heading: "Le plus difficile",
          text: "Le bruit ambiant rendait le modèle moins précis. Nous avons réglé le problème en ajustant les seuils de confiance et en recalibrant le système selon la pièce.",
        },
        {
          heading: "En chiffres",
          items: [
            "48 gestes sur 50 reconnus lors de tests en direct (96 %), sur notre portable de démo calibré",
            "14 grattages sur 15 détectés lors d'un test en direct",
            "202 enregistrements de 5 personnes",
            "Environ 32 000 paramètres, 128 Ko",
          ],
        },
        {
          heading: "Équipe",
          text: "Ian Wilson, Yahya Hallani, Michael Lulic et Eunjun Ko",
        },
        {
          heading: "Notre méthode",
          text: "Quatre personnes ont dirigé cinq agents de programmation IA au moyen d'un seul tableau GitHub partagé.",
        },
      ],
      caveat:
        "C'est une preuve de concept, pas un dispositif médical. Le modèle est beaucoup moins fiable avec des personnes qu'il n'a jamais vues.",
      links: translateLinks(echo.links, ["Site en ligne", "Code"]),
    },
    {
      ...autoapply,
      pitch: {
        headline: "Des candidatures remplies en un clic",
        label: "Internship AutoApply, décembre 2026",
        text: "Une extension Chrome gratuite qui remplit les demandes d'emploi à partir d'un profil enregistré seulement dans votre navigateur.",
        shape: "form",
      },
      summary:
        "Une extension Chrome gratuite qui remplit les demandes d'emploi en un clic, à partir d'un profil enregistré uniquement dans votre navigateur.",
      date: "Décembre 2026",
      media: translateMedia(autoapply.media, [
        {
          alt: "Le panneau de l'extension sur un formulaire d'exercice. Un clic sur Fill this page remplit le formulaire, puis le panneau indique : 23 champs remplis sur 27, 4 à compléter, 2 à vérifier.",
          caption:
            "Un formulaire d'exercice rempli pour un candidat fictif, en vitesse réelle.",
        },
      ]),
      sections: [
        {
          heading: "Pourquoi je l'ai créée",
          text: "En postulant à des stages, j'en ai eu assez de retaper les mêmes renseignements.",
        },
        {
          heading: "Fonctionnement",
          text: "Elle analyse la page, détermine ce que chaque champ demande, l'associe à un profil enregistré et signale ce qui reste à faire, par exemple « Filled 18 of 22 fields » (18 champs remplis sur 22).",
        },
        {
          heading: "Le choix principal",
          text: "J'ai utilisé des règles plutôt que des appels à l'IA, parce que la tâche n'en avait pas besoin. L'extension reste ainsi gratuite, prévisible et privée.",
        },
        {
          heading: "Vous gardez le contrôle",
          text: "Elle marque ce dont elle n'est pas sûre pour que vous le vérifiiez, n'écrase jamais une réponse et n'appuie jamais sur Envoyer.",
        },
        {
          heading: "Le plus difficile",
          text: "Les formulaires Workday ont des listes déroulantes avec recherche qui sont lentes, et des champs qui annulent les valeurs entrées par du code. L'extension imite une vraie saisie au clavier, attend que les listes se chargent et vérifie que chaque valeur est bien restée.",
        },
        {
          heading: "Un bogue marquant",
          text: "Elle a déjà entré 09/2009 au lieu de 09/2026. J'ai découvert que le mois et l'année étaient détectés ensemble, et j'ai corrigé le problème en les traitant séparément.",
        },
        {
          heading: "Mon moment le plus fier",
          text: "La première fois qu'elle a rempli une page entière toute seule.",
        },
        {
          heading: "Tests",
          text: "Plus de 60 tests de bout en bout sur des formulaires d'exercice locaux, en anglais et en français.",
        },
        {
          heading: "Comment je l'ai créée",
          text: "Avec Claude Code comme assistant de programmation, y compris des agents personnalisés de révision et de débogage.",
        },
      ],
      builtWith: [
        "TypeScript",
        "Extensions Chrome (Manifest V3)",
        "Vite",
        "Playwright",
      ],
      links: translateLinks(autoapply.links, ["Code et guide d'installation"]),
    },
    {
      ...gymTracker,
      pitch: {
        headline: "Voir la semaine prendre forme",
        label: "Gym Tracker, mon premier projet personnel",
        text: "Une application pour créer des routines, noter ses séries et voir sa semaine d'entraînement prendre forme. Commencée en septembre 2026, toujours en cours.",
        shape: "dumbbell",
      },
      summary:
        "Une application pour créer des programmes d'entraînement, noter ses séries et voir sa semaine s'additionner.",
      date: "Commencé en septembre 2026, toujours en cours. Mon premier projet personnel.",
      media: translateMedia(gymTracker.media, [
        {
          alt: "Le tableau de bord d'une semaine : 3 entraînements, 1 480 kg de volume et 90 minutes, avec une liste des entraînements récents.",
          caption:
            "Le tableau de bord de la nouvelle version web, avec des entraînements fictifs.",
        },
        {
          alt: "Un entraînement Pull Day avec 3 séries cochées sur 6. Chaque série a ses propres répétitions et son propre poids.",
          caption: "Les séries se cochent une à une dans la version web.",
        },
      ]),
      sections: [
        {
          heading: "Pourquoi je l'ai créée",
          text: "Les applications d'entraînement que j'utilisais n'étaient pas pratiques, et j'en voulais une pensée pour ma vraie façon de m'entraîner.",
        },
        {
          heading: "Fonctionnement",
          text: "On crée un programme, on démarre un entraînement à partir de celui-ci, on coche chaque série et on voit les entraînements, le volume et le temps de la semaine.",
        },
        {
          heading: "Où en est le projet",
          text: "La version locale en Streamlit enregistre de vrais entraînements. Je la reconstruis en application web complète avec FastAPI et Next.js. Pour l'instant, la version web permet de créer des programmes et de démarrer un entraînement, mais elle n'enregistre pas encore les entraînements terminés.",
        },
        {
          heading: "Le plus difficile",
          text: "En joignant les entraînements à leurs nombreuses séries, la durée d'un entraînement pouvait être comptée plus d'une fois. J'ai additionné les entraînements et les séries séparément, puis j'ai comparé les résultats à des valeurs calculées à la main.",
        },
        {
          heading: "Sous le capot",
          text: "Une base de données SQLite de cinq tables, une protection contre le double enregistrement d'un entraînement et des totaux hebdomadaires qui tiennent compte des fuseaux horaires et de l'heure d'été.",
        },
        {
          heading: "Tests",
          text: "Plus de 30 tests pytest, dont les conversions de poids et les rapports hebdomadaires.",
        },
      ],
      links: translateLinks(gymTracker.links, ["Code"]),
    },
  ],

  aboutPage: {
    heading: "À propos",
    experience: "Expérience",
    education: "Formation",
    soccer: "Soccer",
    languages: "Langues",
    tools: "Outils",
  },

  about: {
    resume: {
      label: "CV (PDF, en anglais)",
      href: "/Eunjun-Ko-resume.pdf",
    },
    bio: "J'ai grandi en Corée et j'ai vécu dans trois pays. En passant par trois écoles secondaires, j'ai souvent dû recommencer à zéro, et j'y ai appris à trouver mes repères rapidement. Je me suis lancé en informatique parce que j'étais bon en Python, et j'y suis resté à cause de l'IA. Je veux travailler là où la technologie avance le plus vite, à créer des outils qui facilitent la vie des gens.",
    building:
      "Depuis que je suis jeune, j'adore construire des choses, des ensembles Lego et des casse-têtes sur lesquels je passais des heures jusqu'aux logiciels d'aujourd'hui.",
    soccer:
      "Je joue au soccer de compétition comme défenseur central depuis que je suis jeune, et cela m'a appris à mener depuis l'arrière. Une bonne attaque marque des buts, mais une bonne défense gagne des matchs. Je suis partisan de Tottenham.",
    saying: {
      label: "Un proverbe de mon enfance",
      text: "Les bons mots nous reviennent en bons mots.",
    },
    experience: [
      {
        when: "depuis sept. 2026",
        role: "Logiciel et contrôle",
        organisation: "McGill Formula Electric",
        what: "Refonte du contrôleur de vectorisation du couple dans MATLAB/Simulink et essais dans IPG CarMaker. Révision du micrologiciel C++ d'un nœud CAN basé sur un STM32. Analyse des données de la voiture dans MoTeC.",
      },
      {
        when: "de mai à juin 2026",
        role: "Testeur QA en coréen",
        organisation: "Altagram",
        what: "Tests de jeux non publiés pour repérer les bogues de jouabilité et les erreurs de traduction en coréen, avec plus de 10 testeurs d'autres langues.",
      },
      {
        when: "de janv. à juin 2026",
        role: "Tuteur en mathématiques et en sciences",
        organisation: "Tutorax",
        what: "Cours individuels en ligne pour des élèves du secondaire et du cégep.",
      },
    ],
    education: [
      {
        school: "Université McGill",
        programme:
          "Baccalauréat en ingénierie, génie logiciel (programme coop)",
        when: "D'août 2026 à décembre 2029",
      },
      {
        school: "Collège Marianopolis",
        programme: "Sciences pures et appliquées (Honours)",
        when: "D'août 2024 à mai 2026",
        note: "Liste d'honneur du doyen (Dean's List)",
      },
    ],
    languages: [
      { name: "Coréen", level: "langue maternelle" },
      { name: "anglais", level: "langue maternelle" },
      { name: "français", level: "compétence professionnelle" },
      { name: "mandarin", level: "débutant" },
    ],
    tools: en.about.tools,
  },

  journey: {
    heading: "Trois pays, une seule carte",
    stops: [
      {
        place: "korea",
        country: "Corée",
        city: "Seongnam",
        when: "De la naissance à la 4e année",
        placeholder: {
          story: "Histoire en Corée",
          photos: ["Photo 1 en Corée", "Photo 2 en Corée"],
        },
      },
      {
        place: "china",
        country: "Chine",
        city: "Chongqing",
        when: "De la 4e à la 6e année",
        placeholder: {
          story: "Histoire en Chine",
          photos: ["Photo 1 en Chine", "Photo 2 en Chine"],
        },
      },
      {
        place: "canada",
        country: "Canada",
        city: "Montréal",
        when: "École secondaire, cégep (Marianopolis) et université (McGill)",
        placeholder: {
          story: "Histoire au Canada",
          photos: ["Photo 1 au Canada", "Photo 2 au Canada"],
        },
      },
    ],
  },

  goalsPage: {
    heading: "Objectifs",
    intro:
      "Un tour du circuit Gilles-Villeneuve, à Montréal, représente un an. La voiture est à la date d'aujourd'hui, et chaque drapeau est un objectif.",
    lap: "Le tour {year}",
    oneDayToStart: "Départ dans 1 jour",
    daysToStart: "Départ dans {count} jours",
    progress: "Objectifs atteints : {done} sur {total}",
    film: {
      watch: "Regarder un tour",
      label: "Un tour du circuit, filmé dans le simulateur de course",
      pause: "Pause",
      play: "Lecture",
      failed:
        "La vidéo n'a pas pu démarrer sur cet appareil. La carte et la liste fonctionnent toujours.",
    },
    nextGoal: "Prochain objectif : {goal}",
    noMoreGoals: "En route vers l'arrivée",
    years: "Année",
    done: "Atteint",
    private: "Privé, seulement sur cet ordinateur",
    examples:
      "Ce sont des exemples d'objectifs. Cette page reste hors du site en ligne jusqu'à ce qu'ils soient remplacés.",
    race: {
      drive: "Prendre le volant",
      exit: "Retour à la carte",
      loading: "Préparation de la piste : {percent} %",
      failed:
        "La course n'a pas pu démarrer sur cet appareil. La carte et la liste fonctionnent toujours.",
      again: "Recommencer",
      camera: "Caméra",
      cameras: {
        chase: "Derrière",
        onboard: "Siège du pilote",
        trackside: "Bord de piste",
        cinema: "Télé",
      },
      car: "Voiture",
      cars: { mfe: "MFE 26", f1: "Style F1" },
      assists: {
        on: "Aides : activées",
        off: "Aides : désactivées",
        about:
          "Les aides freinent avant les virages et vous aident à diriger. Désactivez-les pour tout faire vous-même.",
      },
      rain: "Pluie",
      sound: "Son",
      full: "Plein écran",
      keys: "Flèches ou WASD pour conduire, Espace pour freiner, C pour changer de caméra, Échap pour quitter.",
      touch:
        "La voiture accélère toute seule. Dirigez et freinez avec les boutons.",
      left: "Gauche",
      right: "Droite",
      brake: "Frein",
      place: "P{place} sur 6",
      speed: "{speed} km/h",
      go: "Partez !",
      result: "Vous avez terminé P{place} sur 6 en {time}.",
      credits: [
        {
          before: "La course : données du circuit de",
          link: {
            label: "TUM racetrack database",
            href: "https://github.com/TUMFTM/racetrack-database",
          },
        },
        {
          before: "arbres créés avec",
          link: {
            label: "EZ-Tree",
            href: "https://github.com/dgreenheck/ez-tree",
          },
        },
      ],
      notice: "Aucun lien avec la Formule 1.",
    },
    mapCredit: {
      before: "Données cartographiques ©",
      link: {
        label: "les contributeurs d'OpenStreetMap",
        href: en.goalsPage.mapCredit.link.href,
      },
    },
  },

  shootout: {
    open: "Tirer un penalty",
    aim: "Choisissez un coin. Vous avez {count} tirs.",
    goal: "But!",
    saved: "Arrêt!",
    score: "{goals} sur {shots}",
    result: "Fin du match : {goals} buts sur {shots} tirs.",
    again: "Rejouer",
    spots: [
      "En haut à gauche",
      "En haut au centre",
      "En haut à droite",
      "En bas à gauche",
      "En bas au centre",
      "En bas à droite",
    ],
  },

  contact: {
    heading: "Contact",
    links: en.contact.links,
  },

  notFound: {
    heading: "Page introuvable",
    text: "Cette page n'existe pas ou a été déplacée.",
    links: [
      { label: "Aller à l'accueil", href: "/" },
      { label: "Voir les projets", href: "/projects" },
    ],
  },
};
