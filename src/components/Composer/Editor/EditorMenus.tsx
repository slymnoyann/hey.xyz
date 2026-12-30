import GroupMentionPicker from "@/components/Composer/Editor/GroupMentionPicker";
import AccountMentionPicker from "./AccountMentionPicker";
import EmojiPicker from "./EmojiPicker";

const EditorMenus = () => {
  return (
    <>
      <AccountMentionPicker />
      <GroupMentionPicker />
      <EmojiPicker />
    </>
  );
};

export default EditorMenus;
