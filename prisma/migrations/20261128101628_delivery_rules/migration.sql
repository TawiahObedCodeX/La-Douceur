-- AlterTable
ALTER TABLE "DeliveryZone" ADD COLUMN     "freeDeliveryThreshold" INTEGER;

-- AlterTable
ALTER TABLE "StoreSettings" ADD COLUMN     "storeLatitude" DOUBLE PRECISION,
ADD COLUMN     "storeLongitude" DOUBLE PRECISION;
