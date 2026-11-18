-- Son tarih artık eğitim bazlı (Training.dueDate); şirket geneli son tarih isteğe bağlı
ALTER TABLE "Company" ALTER COLUMN "deadline" DROP NOT NULL;
