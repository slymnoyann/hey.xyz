import type { ReferralPageContent } from "./en";

export const referralPageEs: ReferralPageContent = {
  pageTitle: "Programa de referidos • Hey",
  sections: {
    eligibility: {
      heading: "Quién puede participar",
      paragraph:
        "Los miembros Basic, Pro y Ultra activos pueden generar enlaces de referido y ganar HP por referidos. Tu enlace usa tu nombre de usuario de Hey y tiene este formato: hey.xyz/?ref=tunombre."
    },
    howItWorks: {
      bullets: [
        "Comparte tu enlace personal de referido con alguien nuevo en Hey.",
        "Se registran en Hey y completan el onboarding.",
        "Cuando hagan su primer comentario, repost o cita de pago, recibes 5 HP (Hey Points).",
        "Cada usuario referido puede activar esta recompensa una sola vez. No se permiten autorreferidos."
      ],
      heading: "Cómo funciona"
    },
    intro: {
      heading: "Invita amigos, gana Hey Points",
      paragraph:
        "El programa de referidos de Hey recompensa a los miembros Premium activos cuando nuevos usuarios se unen a través de su enlace y realizan su primera acción social de pago en la plataforma."
    },
    more: {
      heading: "Más información",
      leaderboard: {
        afterLink:
          " para ver la clasificación de todos los tiempos que incluye HP por referidos.",
        beforeLink: "Consulta la ",
        linkLabel: "clasificación"
      },
      settings: {
        afterLink: " para copiar tu enlace personal.",
        beforeLink: "Ve a ",
        linkLabel: "Ajustes → Referidos"
      },
      socialPayment: {
        afterLink: " para saber cómo funcionan las acciones de pago.",
        beforeLink: "Lee la página de ",
        linkLabel: "Social payment"
      }
    },
    rewards: {
      heading: "Qué ganas",
      paragraph:
        "El HP por referidos se suma a tu total de Hey Points de todos los tiempos en la clasificación. No cambia las ganancias on-chain en GHO de tu perfil. La clasificación de la campaña de junio es independiente y no se ve afectada por el HP de referidos."
    }
  },
  title: "Programa de referidos",
  updatedAt: "20 de junio de 2026",
  updatedLabel: "Actualizado"
};
