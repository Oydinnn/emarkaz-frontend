import { useLanguage } from "../../contexts/LanguageContext";
import RatingView from "../Rating/RatingView";

export default function StudentRating() {
  const { t } = useLanguage();
  return <RatingView title={t("student_rating") || "Reyting"} />;
}
