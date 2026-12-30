export const CREATE_POST_ABI = [
  {
    inputs: [
      {
        components: [
          { name: "author", type: "address" },
          { name: "contentURI", type: "string" },
          { name: "repostedPostId", type: "uint256" },
          { name: "quotedPostId", type: "uint256" },
          { name: "repliedPostId", type: "uint256" },
          {
            components: [
              { name: "ruleAddress", type: "address" },
              { name: "configSalt", type: "bytes32" },
              {
                components: [
                  { name: "configure", type: "bool" },
                  {
                    components: [
                      { name: "key", type: "bytes32" },
                      { name: "value", type: "bytes" }
                    ],
                    name: "ruleParams",
                    type: "tuple[]"
                  }
                ],
                name: "configurationChanges",
                type: "tuple"
              },
              {
                components: [
                  { name: "ruleSelector", type: "bytes4" },
                  { name: "isRequired", type: "bool" },
                  { name: "enabled", type: "bool" }
                ],
                name: "selectorChanges",
                type: "tuple[]"
              }
            ],
            name: "ruleChanges",
            type: "tuple[]"
          },
          {
            components: [
              { name: "key", type: "bytes32" },
              { name: "value", type: "bytes" }
            ],
            name: "extraData",
            type: "tuple[]"
          }
        ],
        name: "postParams",
        type: "tuple"
      },
      {
        components: [
          { name: "key", type: "bytes32" },
          { name: "value", type: "bytes" }
        ],
        name: "customParams",
        type: "tuple[]"
      },
      {
        components: [
          { name: "ruleAddress", type: "address" },
          { name: "configSalt", type: "bytes32" },
          {
            components: [
              { name: "key", type: "bytes32" },
              { name: "value", type: "bytes" }
            ],
            name: "ruleParams",
            type: "tuple[]"
          }
        ],
        name: "feedRulesParams",
        type: "tuple[]"
      },
      {
        components: [
          { name: "ruleAddress", type: "address" },
          { name: "configSalt", type: "bytes32" },
          {
            components: [
              { name: "key", type: "bytes32" },
              { name: "value", type: "bytes" }
            ],
            name: "ruleParams",
            type: "tuple[]"
          }
        ],
        name: "rootPostRulesParams",
        type: "tuple[]"
      },
      {
        components: [
          { name: "ruleAddress", type: "address" },
          { name: "configSalt", type: "bytes32" },
          {
            components: [
              { name: "key", type: "bytes32" },
              { name: "value", type: "bytes" }
            ],
            name: "ruleParams",
            type: "tuple[]"
          }
        ],
        name: "quotedPostRulesParams",
        type: "tuple[]"
      }
    ],
    name: "createPost",
    outputs: [{ type: "uint256" }],
    stateMutability: "payable",
    type: "function"
  }
] as const;
