export interface CopyrightPageContent {
  pageTitle: string;
  title: string;
  updatedAt: string;
  updatedLabel: string;
  dmcaUrl: string;
  sections: {
    notification: {
      heading: string;
      p1: string;
      p2: string;
      dmcaBefore: string;
      dmcaAfter: string;
      p4: string;
    };
    notice: {
      heading: string;
      steps: string[];
      statementsIntro: string;
      statements: string[];
      step5: string;
      deliver: string;
      agentName: string;
      emailLabel: string;
      email: string;
    };
  };
}

export const copyrightPage: CopyrightPageContent = {
  dmcaUrl: "http://www.copyright.gov/legislation/dmca.pdf",
  pageTitle: "Copyright Policy",
  sections: {
    notice: {
      agentName: "Hey Designated Copyright Agent: Yoginth",
      deliver:
        "Deliver this Notice, with all items completed, to Hey's Designated Copyright Agent:",
      email: "copyright@hey.xyz",
      emailLabel: "Email:",
      heading: 'DMCA Notice of Alleged Infringement ("Notice")',
      statements: [
        '"I hereby state that I have a good faith belief that the disputed use of the copyrighted material is not authorized by the copyright owner, its agent, or the law (e.g., as a fair use)."',
        '"I hereby state that the information in this Notice is accurate and, under penalty of perjury, that I am the owner, or authorized to act on behalf of the owner, of the copyright or of an exclusive right under the copyright that is allegedly infringed."'
      ],
      statementsIntro:
        "4. Include both of the following statements in the body of the Notice:",
      step5:
        "5. Provide your full legal name and your electronic or physical signature.",
      steps: [
        "1. Identify the copyrighted work that you claim has been infringed, or - if multiple copyrighted works are covered by this Notice - you may provide a representative list of the copyrighted works that you claim have been infringed.",
        "2. Identify the material that you claim is infringing (or to be the subject of infringing activity) and that is to be removed or access to which is to be disabled, and information reasonably sufficient to permit us to locate the material, including at a minimum, if applicable, the URL of the link shown on the Site(s) where such material may be found.",
        "3. Provide your mailing address, telephone number, and email address."
      ]
    },
    notification: {
      dmcaAfter:
        ', Hey will respond expeditiously to claims of copyright infringement committed using the Hey website, app, or other Hey owned or controlled online network services accessible through a mobile device or other type of device (the "Sites") that are reported to Hey\'s Designated Copyright Agent, identified in the sample notice below.',
      dmcaBefore:
        "In accordance with the Digital Millennium Copyright Act of 1998, the text of which may be found on the U.S. Copyright Office website at ",
      heading: "Notification of Copyright Infringement",
      p1: 'Hey ("Hey.xyz") respects the intellectual property rights of others and expects its users to do the same.',
      p2: "It is Hey's policy, in appropriate circumstances and at its discretion, to disable the accounts of users who repeatedly infringe the copyrights of others.",
      p4: "If you are a copyright owner, or are authorized to act on behalf of one, or authorized to act under any exclusive right under copyright, please report alleged copyright infringements taking place on or through the Sites by completing the following DMCA Notice of Alleged Infringement and delivering it to Hey's Designated Copyright Agent. Upon receipt of the Notice as described below, Hey will take whatever action, in its sole discretion, it deems appropriate, including removal of the challenged material from the Sites."
    }
  },
  title: "Copyright Policy",
  updatedAt: "October 22, 2024",
  updatedLabel: "Updated"
};
