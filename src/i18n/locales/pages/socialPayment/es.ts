import type { SocialPaymentPageContent } from "./en";

export const socialPaymentPageEs: SocialPaymentPageContent = {
  metaDescription:
    "En Hey, la interacción real paga a los creadores. Comentarios, reposts y citas envían valor automáticamente al autor de la publicación original.",
  pageTitle: "Hey Social Payment",
  sections: {
    earn: {
      bullets: [
        "Tú escribes la publicación. Otros pagan una pequeña tarifa para comentar, repostear o citar.",
        "Tu parte llega a tu wallet cuando se confirma su transacción. Sin botón de reclamo, sin sala de espera.",
        "Las respuestas más abajo en el hilo también te pagan a ti como autor de la publicación original.",
        "Los likes siguen siendo gratis. Las acciones de pago son las que financian a los creadores.",
        "Las mismas reglas para todos. Sin mínimos de seguidores, sin niveles especiales."
      ],
      heading: "Por qué les gusta a los creadores",
      paragraph:
        "Las buenas publicaciones merecen más que likes. En Hey, cuando alguien hace una acción real en tu post, parte de lo que paga llega a ti. Está integrado en la app, se liquida on-chain y es tan simple que puedes olvidarte de la técnica y seguir creando."
    },
    fees: {
      example:
        "Imagina esto: publicas un post, alguien paga para dejar un comentario. Así es donde va su {symbol} (antes del gas de la red).",
      heading: "Cuánto cuesta",
      note: "Todo se liquida en una sola confirmación. No tienes que perseguir pagos después.",
      tableIntro: "Importes actuales en Hey (en {symbol}, antes del gas):"
    },
    intro: {
      heading: "Publica. Cobra cuando la gente aparece.",
      paragraph:
        "Hey Social Payment convierte comentarios, reposts y citas en apoyo real para creadores. Quien hace la acción paga una pequeña tarifa en {symbol}. Parte va al autor de la publicación original. Parte apoya la red. Los importes están fijados on-chain, y tu wallet siempre muestra el total antes de confirmar."
    },
    more: {
      heading: "Próximos pasos",
      items: {
        changes: {
          afterLink:
            " para ver cómo encaja Hey. Si una tarifa alguna vez difiere, confía en el importe de tu wallet.",
          beforeLink:
            "Las tarifas pueden cambiar con las actualizaciones. Lee ",
          linkLabel: "Cómo funciona Hey"
        },
        leaderboard: {
          afterLink: " para ver quién está ganando más en este periodo.",
          beforeLink: "Explora la ",
          linkLabel: "clasificación de premios a creadores"
        },
        ownPosts: {
          afterLink: ".",
          beforeLink: "¿Nuevo por aquí? Empieza con ",
          linkLabel: "Cómo funciona Hey"
        },
        wallet: {
          afterTerms: ".",
          beforeWalletLink: "Consulta tu saldo en ",
          betweenLinks: ". Los detalles legales están en ",
          termsLabel: "Términos y Condiciones",
          walletLabel: "Wallet de la cuenta"
        }
      }
    },
    pay: {
      heading: "Cuando interactúas con otros",
      paragraph:
        "Comentar, repostear o citar abre una breve confirmación de wallet después de publicar. Esa tarifa es cómo apoyas al creador cuya publicación estás ampliando. El gas de la red es aparte. Si interactúas con tu propia publicación original, sigues pagando la tarifa, pero la parte del autor va a la tesorería para que no puedas inflar tus propios ingresos."
    },
    scenarios: {
      heading: "Cómo se siente día a día",
      intro: "Algunos momentos cotidianos. Sin jerga, solo lo que ocurre.",
      items: [
        {
          answer:
            "Confirman una pequeña tarifa. Tu parte llega automáticamente. Tú sigues creando; el pago se cuida solo.",
          question: "Alguien comenta tu publicación."
        },
        {
          answer:
            "Sigues cobrando. Las respuestas anidadas apoyan al autor de la publicación original (tú), no solo a la última persona que habló.",
          question: "La conversación sigue bajo tu publicación."
        },
        {
          answer:
            "Citas y reposts siguen la misma idea: pagaron para amplificar tu post, y tu parte de autor llega.",
          question: "Alguien te cita o te repostea."
        },
        {
          answer:
            "Pagas una pequeña tarifa para apoyar su publicación original. Si respondes bajo un comentario, esa parte sigue yendo a quien empezó el hilo, no al comentarista del medio.",
          question: "Te unes a la publicación de otra persona."
        },
        {
          answer:
            "Puedes. La tarifa sigue aplicando, pero la parte del autor va a la tesorería. Interacción honesta, sin trucos de autoimpulso.",
          question: "Comentas tu propia publicación."
        },
        {
          answer:
            "Publicar un post nuevo también usa Social Payment para que la configuración de tarifas quede asociada. En posts nuevos, el plan actual envía el importe completo a la tesorería del protocolo. Mira la tabla abajo.",
          question: "Publicas algo nuevo."
        }
      ]
    }
  },
  title: "Hey Social Payment",
  updatedAt: "30 de agosto de 2026",
  updatedLabel: "Actualizado"
};
