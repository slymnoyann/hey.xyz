import type { GuidelinesPageContent } from "./en";

export const guidelinesPageEs: GuidelinesPageContent = {
  intro:
    "Para proteger a todos en Hey y evitar el spam, hemos establecido algunas reglas. Léelas con atención y recuérdalas siempre que publiques en Hey o modifiques tu cuenta.",
  pageTitle: "Normas de la comunidad",
  sections: {
    copyright: {
      heading: "Derechos de autor y marcas",
      text: "No está permitido infringir los derechos de propiedad intelectual de terceros, incluidos los derechos de autor y las marcas."
    },
    feedback: {
      beforeLink:
        "Si tienes comentarios sobre estas reglas o alguna pregunta, ",
      contactUs: "contáctanos",
      heading: "Comentarios"
    },
    impersonation: {
      heading: "Suplantación de identidad",
      p1: "No está permitido suplantar a otras personas en Hey.",
      p2: "Sabemos que a algunos les gusta crear cuentas con nombres de personas conocidas a modo de parodia. Si haces algo así, usa la sección «Sobre mí» de tu cuenta para informar a otros usuarios de que es una cuenta de parodia. Debes hacerlo de forma clara y fácil de ver.",
      suspension: {
        bold: "Esta es una decisión o función propia de Hey, no del protocolo.",
        heading: "Suspensión",
        p1: "La suspensión de cuentas solo se aplica en Hey, no en Lens. Las decisiones las toma el equipo de Hey y no están automatizadas.",
        p2: "Nos reservamos el derecho de eliminar cualquier cuenta que infrinja estas normas, con o sin previo aviso."
      }
    },
    nudity: {
      heading: "Desnudez",
      intro:
        "Hey no es un lugar para mostrar, compartir ni promover ninguna forma de los siguientes tipos de contenido:",
      listItems: ["Desnudez", "Contenido sexual"],
      outro:
        "Intenta mantener Hey apto para todas las edades (sobre todo en imágenes, vídeos, audio y enlaces)."
    },
    safety: {
      heading: "Seguridad",
      intro:
        "No está permitido mostrar, compartir ni promover ninguno de los siguientes:",
      listItems: [
        "Violencia",
        "Abuso",
        "Acoso",
        "Discurso de odio",
        "Contenido dañino (incluidas autolesiones e ideación suicida)",
        "Contenido ilegal o ilícito"
      ]
    },
    spam: {
      heading: "Spam",
      intro: "No está permitido usar Hey como plataforma para:",
      listItems: [
        "Manipular a otros usuarios",
        "Crear un gran número de cuentas",
        "Compartir cantidades excesivas de contenido de cualquier tipo («spam»)",
        "Farmear airdrops"
      ],
      outro: "Si tu cuenta está suspendida, no puedes crear cuentas nuevas."
    }
  },
  title: "Normas de la comunidad"
};
