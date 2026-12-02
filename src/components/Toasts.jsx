export default function Toasts({ toasts }) {
  return (
    <div className="toasts">
      {toasts.map((t) => (
        <div className="toast" key={t.id}>
          {t.icon && <img src={t.icon} alt="" className="px" />}
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}
