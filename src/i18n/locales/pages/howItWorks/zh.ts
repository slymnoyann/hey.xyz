export const howItWorksPageZh = {
  lensDocsUrl: "https://docs.lens.xyz/docs/what-is-lens",
  lensUrl: "https://www.lens.xyz",
  pageTitle: "Hey 如何运作",
  sections: {
    costs: {
      heading: "6. 费用、Gas 与终局性",
      p1: "除上文 Hey 社交支付的合计金额外，其他手续费与 Gas 费用由网络与市场状况决定，而非由 Hey 决定；具体数额可能变动，请以你的钱包显示的应付金额为准。即使后续因 Hey 无法控制的原因导致操作失败，你也仍可能承担已发生的费用。",
      p2After: "（含第 10 条）。",
      p2Before:
        "已成功上链的交易具有终局性。关于退款与链上终局性的约定，请参阅我们的",
      termsLink: "条款与条件"
    },
    creating: {
      heading: "3. 发帖、评论、引用帖与转帖",
      p1: "当你通过 Hey 发布内容或与内容互动时，应用会组装最终在区块链上确认的请求。视操作而定，这可能包括创建或更新链上记录、挂载协议模块，或按网络要求以原生代币支付协议费用（例如在适用情形下在 Lens Chain 上以原生 {symbol} 结算）。正文与媒体通常经由 Lens 技术栈上传至去中心化存储；本站仅在界面中呈现这些内容。",
      p2After:
        "，也无法通过 Hey 单方面撤销；你在产品中可编辑或删除的内容，依 Lens 与网络规则，仍可能在链上或索引中留下痕迹。",
      p2Before: "请把成功的链上步骤视为",
      p2Bold: "永久"
    },
    learnMore: {
      heading: "8. 延伸阅读",
      lensDocs: "Lens 文档",
      privacy: "隐私政策",
      support: "支持",
      terms: "条款与条件"
    },
    networkFees: {
      heading: "5. 发布内容相关的网络费用（原生 {symbol}）",
      p1: "对许多操作而言，当你的内容上链并完成索引后，Hey 会引导你完成 Hey 社交支付步骤：你为发布挂载费用模块，再在单独的交易中发送所需的 native {symbol}。这笔款项会在链上于协议金库与（部分操作涉及的）",
      p1After:
        "之间拆分，后者即你所评论、转帖或引用之帖的作者账户。拆分比例由 Hey 所使用的协议模块固定，而非由 Hey 人工开账单。",
      p1Bold: "你所互动帖子之作者",
      p2: "Hey 当前为各网络配置的、扣除 Gas 前的合计金额（下文均以 {symbol} 计价）：",
      p3After:
        "用于发布相关的链上步骤以及每一笔费用步骤；Gas 与上述金额分列。若 Lens 协议或本应用更新，数字可能发生变化；你的钱包将始终展示你即将发送的确切原生代币数额。",
      p3Before: "此外你还需支付",
      p3Bold: "gas"
    },
    storage: {
      afterPrivacy: "说明了 Hey 如何在本站处理信息（含统计分析）。",
      beforePrivacy:
        "媒体与元数据可能经由与 Lens 相关的存储与基础设施提供方保存或中继。使用 Hey 还意味着你将依赖钱包服务商、RPC 提供方以及公共区块链，它们各自受制于不同的条款与隐私实践。请参阅我们的",
      heading: "7. 内容存储与第三方服务",
      privacyLink: "隐私政策"
    },
    wallet: {
      heading: "2. 你的钱包与你的账户",
      paragraph:
        "你使用兼容 EVM 的钱包登录；钱包密钥控制你在链上的 Lens 账户。Hey 不托管你的私钥，不掌管你钱包内的资金，也不作为你与网络及智能合约之间交易的当事方。你有责任妥善保管钱包与助记词，并在确认前仔细核对钱包展示的每一笔授权与交易。"
    },
    walletPrompts: {
      afterBold:
        "次单独的钱包确认。例如：一步可为发布注册或挂载协议费用模块，另一步则可能支付对应的网络费用；每一步都是独立交易。在流程未完成前请勿关闭此浏览器标签页，并在确认前认真阅读钱包中的每一项提示。",
      beforeBold: "部分流程需要",
      bold: "多次",
      heading: "4. 钱包为何会多次弹出确认"
    },
    whatHeyIs: {
      afterLink:
        " 的客户端，面向建立在公有区块链上的去中心化社交图谱。本站帮助你阅读、创作并与各类内容互动（帖子、转帖、引用帖、评论等）；这些内容锚定在链上并依托协议相关基础设施存储--Hey 不把自有封闭数据库当作唯一真实来源。",
      beforeLink: "Hey 是 ",
      heading: "1. Hey 是什么"
    }
  },
  title: "Hey 如何运作",
  updatedAt: "2026年5月15日",
  updatedLabel: "更新"
};
