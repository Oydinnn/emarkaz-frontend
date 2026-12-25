// Video pleer: YouTube havolasi bo'lsa — platforma ichida YouTube pleeri, aks holda eski yuklangan fayl
import { youtubeEmbed, youtubeId } from "../../utils/homeworkDeadline";

export default function VideoPlayer({ url, fileSrc, className = "" }) {
  const yt = youtubeId(url);
  if (yt) {
    return (
      <div className={`relative w-full ${className}`} style={{ paddingTop: "56.25%" }}>
        <iframe
          src={youtubeEmbed(yt)}
          title="Video dars"
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  return <video src={fileSrc} controls autoPlay className={`h-auto max-h-[70vh] w-full ${className}`} />;
}
