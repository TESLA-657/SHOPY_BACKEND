window.SHOPY_CONFIG = {
  contractVersion: "SHOPY-CONDITIONS-2026-12",
  backend: {
    url: "https://script.google.com/macros/s/AKfycbxkLMbxHI2c_4qCz-rbM8OI-wGI2xEpn-gPJ52PLvQJZP7PwPxGpkkx9dk-XSVM33wE/exec",
    githubPagesOrigin: "https://tesla-657.github.io",
    githubPagesPath: "/SHOPY_BACKEND/",
    // Les deux origines exactes peuvent etre utilisees par les redirections Apps Script.
    allowedOrigins: [
      "https://script.google.com",
      "https://script.googleusercontent.com"
    ]
  },
  offers: {
    essentielle: {
      id: "essentielle",
      name: "Essentielle",
      price: 1500000,
      summary: "Une presence professionnelle pour vendre avec confiance.",
      limit: "Nombre de biens inclus a confirmer avant publication",
      features: [
        "Site vitrine responsive",
        "Presentation du vendeur ou de l'agence",
        "Selection de biens",
        "Photos, descriptions et contacts essentiels",
        "Boutons WhatsApp"
      ]
    },
    professionnelle: {
      id: "professionnelle",
      name: "Professionnelle",
      price: 2500000,
      summary: "Un catalogue clair pour presenter plusieurs biens.",
      limit: "Nombre de biens, filtres et mise a jour a definir",
      features: [
        "Fonctionnalites de l'offre Essentielle",
        "Catalogue immobilier",
        "Fiches detaillees",
        "Prix, superficie, localisation et description",
        "Recherche et filtres",
        "Contact WhatsApp sur chaque annonce"
      ]
    },
    premium: {
      id: "premium",
      name: "Premium",
      price: 5000000,
      summary: "Une solution avancee sur etude.",
      limit: "Tarif a partir de 5 000 000 GNF - devis obligatoire",
      features: [
        "Fonctionnalites de l'offre Professionnelle",
        "Etude d'une interface d'administration",
        "Gestion avancee des annonces",
        "Categories multiples",
        "Demandes de contact",
        "Fonctionnalites personnalisees"
      ]
    }
  },
  options: {
    domain: { id: "domain", name: "Nom de domaine personnalise", price: 250000, external: true },
    email: { id: "email", name: "Adresse email professionnelle", price: 150000, external: true },
    admin: { id: "admin", name: "Interface d'administration", price: 750000 },
    training: { id: "training", name: "Formation a l'utilisation", price: 300000 },
    maintenance: { id: "maintenance", name: "Maintenance mensuelle", price: 500000, external: true }
  }
};
