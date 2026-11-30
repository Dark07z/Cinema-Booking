import LoadingSpinner from './LoadingSpinner';

export default function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-[#0b0f19]">
      <LoadingSpinner text="Đang tải trang..." />
    </div>
  );
}
