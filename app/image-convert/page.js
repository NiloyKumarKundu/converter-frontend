import AppLayout from '@/components/layout/AppLayout';
import ImageConvert from '@/components/tools/ImageConvert';

export const metadata = { title: 'Convert Images — Converter' };

export default function ImageConvertPage() {
  return (
    <AppLayout pageTitle="Convert Images">
      <ImageConvert />
    </AppLayout>
  );
}
