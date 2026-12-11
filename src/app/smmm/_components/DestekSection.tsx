import { PageHeading, Card } from "@/components/ui/Card";
import { LifeBuoy, Mail, Phone } from "lucide-react";

export function DestekSection() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Destek" subtitle="gelirler.net destek ekibine ulaş" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="flex flex-col gap-2">
          <LifeBuoy size={18} className="text-[#0D9488]" />
          <span className="text-sm font-bold text-foreground">Yeni Talep Oluştur</span>
          <span className="text-xs text-muted-text">
            Teknik veya entegrasyon sorunlarını bildir.
          </span>
        </Card>
        <Card className="flex flex-col gap-2">
          <Mail size={18} className="text-[#0D9488]" />
          <span className="text-sm font-bold text-foreground">destek@gelirler.net</span>
          <span className="text-xs text-muted-text">Ortalama yanıt: 4 saat içinde</span>
        </Card>
        <Card className="flex flex-col gap-2">
          <Phone size={18} className="text-[#0D9488]" />
          <span className="text-sm font-bold text-foreground">0850 000 00 00</span>
          <span className="text-xs text-muted-text">Hafta içi 09:00 – 18:00</span>
        </Card>
      </div>
    </div>
  );
}
