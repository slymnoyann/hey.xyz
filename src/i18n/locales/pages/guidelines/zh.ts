import type { GuidelinesPageContent } from "./en";

export const guidelinesPageZh: GuidelinesPageContent = {
  intro:
    "为保障 Hey 全体用户体验并遏制垃圾信息，我们制定了以下规则。请认真阅读，并在发布内容或更改账户设置时自觉遵守。",
  pageTitle: "社区准则",
  sections: {
    copyright: {
      heading: "版权与商标",
      text: "你不得侵害他人的知识产权，包括但不限于版权与商标。"
    },
    feedback: {
      beforeLink: "如对这些规则有意见或疑问，欢迎",
      contactUs: "联系我们",
      heading: "意见反馈"
    },
    impersonation: {
      heading: "禁止冒充他人",
      p1: "你不得在 Hey 上冒充其他人。",
      p2: "我们理解，有人会用名人的名字开设账户做恶搞。若你这么做，请务必在账号的「关于我」一栏以显而易见、容易被理解的方式写明该账号为恶搞／仿冒账号。",
      suspension: {
        bold: "上述处置由 Hey 平台自行决定并实现，不构成协议层面的统一规则或功能。",
        heading: "暂停账号",
        p1: "账号暂停仅影响你在 Hey 上的使用体验，不涉及你在 Lens 上的协议身份；是否暂停账号由 Hey 团队人工判断，不会自动批量执行。",
        p2: "我们保留随时暂停或下架任何违反本准则账号的权利，且不保证事先另行通知。"
      }
    },
    nudity: {
      heading: "裸露及色情内容",
      intro: "Hey 不是展示、分享或推广以下内容的地方：",
      listItems: ["裸露", "色情内容"],
      outro:
        "请尽量让 Hey 保持适合家庭浏览的氛围（务必留意所有图片、视频、音频与外链）。"
    },
    safety: {
      heading: "安全守则",
      intro: "你不得展示、传播或怂恿下列内容：",
      listItems: [
        "暴力内容",
        "虐待行为",
        "骚扰言论或行为",
        "仇恨言论",
        "危害性内容（含自残、自杀相关内容）",
        "违法或非法内容"
      ]
    },
    spam: {
      heading: "垃圾信息与滥用",
      intro: "你不得把 Hey 当作以下行为的工具：",
      listItems: [
        "操纵其他用户",
        "批量注册大量账号",
        "发布过量任何类型的内容（即「灌水」／垃圾信息）",
        "套取空投奖励的刷号行为"
      ],
      outro: "若你的账号已被暂停，你不得以任何形式注册或使用新账号规避限制。"
    }
  },
  title: "社区准则"
};
