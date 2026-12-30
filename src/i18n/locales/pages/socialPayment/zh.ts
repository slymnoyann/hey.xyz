import type { SocialPaymentPageContent } from "./en";

export const socialPaymentPageZh: SocialPaymentPageContent = {
  metaDescription:
    "在 Hey，真实互动会回报创作者。评论、转发和引用会自动把价值送给原帖作者。",
  pageTitle: "Hey Social Payment",
  sections: {
    earn: {
      bullets: [
        "你写帖子。别人付一小笔费用来评论、转发或引用。",
        "对方交易确认后，你的份额会进入钱包。没有领取按钮，也没有等候室。",
        "帖子串更深层的回复，仍然付给你这位原帖作者。",
        "点赞保持免费。资助创作者的是付费动作。",
        "规则人人一样。没有粉丝门槛，也没有特殊等级。"
      ],
      heading: "创作者为什么喜欢",
      paragraph:
        "好内容值得的不只是点赞。在 Hey，当有人对你的帖子做出真实动作时，他们支付金额的一部分会给你。它嵌在应用里，链上结算，简单到你可以忘掉底层细节，继续创作。"
    },
    fees: {
      example:
        "可以这样想：你发了一条帖，有人为评论付费。他们的 {symbol} 会去往这里（不含网络 gas）。",
      heading: "费用是多少",
      note: "一切在一次确认中结算。你不必事后追着要付款。",
      tableIntro: "Hey 当前金额（以 {symbol} 计，不含 gas）："
    },
    intro: {
      heading: "发帖。有人互动时获得回报。",
      paragraph:
        "Hey Social Payment 把评论、转发和引用变成对创作者的真实支持。采取动作的人支付一小笔 {symbol} 费用。一部分给原帖作者。一部分支持网络。金额在链上固定，钱包会在你确认前始终显示总额。"
    },
    more: {
      heading: "下一步",
      items: {
        changes: {
          afterLink:
            "，了解 Hey 如何运转。如果费用有时不一致，以钱包中的金额为准。",
          beforeLink: "费用可能随更新变化。请阅读 ",
          linkLabel: "Hey 如何运作"
        },
        leaderboard: {
          afterLink: "，看看这段时间谁赚得最多。",
          beforeLink: "浏览 ",
          linkLabel: "创作者奖排行榜"
        },
        ownPosts: {
          afterLink: "。",
          beforeLink: "刚来？从 ",
          linkLabel: "Hey 如何运作"
        },
        wallet: {
          afterTerms: "。",
          beforeWalletLink: "在 ",
          betweenLinks: " 查看余额。法律详情见 ",
          termsLabel: "条款与条件",
          walletLabel: "账户钱包"
        }
      }
    },
    pay: {
      heading: "当你与他人互动时",
      paragraph:
        "评论、转发或引用后，发布时会出现简短的钱包确认。这笔费用就是你在支持自己所延续的那条帖子的创作者。网络 gas 另计。如果你与自己的原帖互动，仍需支付费用，但作者份额会进入金库，这样你无法虚增自己的收入。"
    },
    scenarios: {
      heading: "日常是什么感觉",
      intro: "几个日常瞬间。没有术语，只讲发生了什么。",
      items: [
        {
          answer:
            "他们确认一小笔费用。你的份额自动到账。你继续创作；付款会自己完成。",
          question: "有人评论了你的帖子。"
        },
        {
          answer:
            "你仍然会获得报酬。嵌套回复支持的是原帖作者（你），而不只是最后发言的人。",
          question: "对话在你的帖子下继续。"
        },
        {
          answer:
            "引用和转发是同一思路：他们付费放大你的帖子，作者份额随之给你。",
          question: "有人引用或转发了你。"
        },
        {
          answer:
            "你支付一小笔费用来支持他们的原帖。如果你在某条评论下回复，该份额仍归开启帖子串的人，而不是中间的评论者。",
          question: "你加入别人的帖子。"
        },
        {
          answer:
            "可以。费用照样收取，但作者份额进入金库。真诚互动，没有自我刷量的花招。",
          question: "你评论自己的帖子。"
        },
        {
          answer:
            "发布新帖也会使用 Social Payment，让费用设置保持挂载。对新帖，当前规则会把全部金额送入协议金库。见下方表格。",
          question: "你发布新内容。"
        }
      ]
    }
  },
  title: "Hey Social Payment",
  updatedAt: "2026年8月30日",
  updatedLabel: "更新于"
};
