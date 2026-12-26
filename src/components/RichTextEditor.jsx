// Uyga vazifa matni uchun muharrir (Quill): sarlavha, qalin, kursiv, ro'yxat, havola, kod
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import "./richText.css";

const MODULES = {
  toolbar: [
    [{ header: 1 }, { header: 2 }],
    ["bold", "italic", "underline", "strike"],
    ["blockquote", "code-block"],
    [{ list: "ordered" }, { list: "bullet" }],
    [{ indent: "-1" }, { indent: "+1" }],
    ["link"],
    ["clean"],
  ],
};
const FORMATS = ["header", "bold", "italic", "underline", "strike", "blockquote", "code-block", "list", "indent", "link"];

export default function RichTextEditor({ value, onChange, placeholder, minHeight = 140 }) {
  return (
    <div className="rich-editor" style={{ "--rich-min-h": `${minHeight}px` }}>
      <ReactQuill theme="snow" value={value} onChange={onChange} modules={MODULES} formats={FORMATS} placeholder={placeholder} />
    </div>
  );
}
