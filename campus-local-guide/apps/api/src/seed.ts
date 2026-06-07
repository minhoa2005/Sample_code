import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { UserRole, UserStatus, TrustLevel, LocationStatus, LocationSource } from '@campus/shared';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const userModel = app.get(getModelToken('User'));
  const categoryModel = app.get(getModelToken('Category'));
  const tagModel = app.get(getModelToken('Tag'));
  const locationModel = app.get(getModelToken('Location'));

  console.log('🌱 Seeding database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('Admin123!', 12);
  await userModel.findOneAndUpdate(
    { email: 'admin@campusguide.vn' },
    {
      email: 'admin@campusguide.vn',
      password: adminPassword,
      role: UserRole.ADMIN,
      name: 'Admin',
      status: UserStatus.ACTIVE,
      trust_score: 100,
      trust_level: TrustLevel.TRUSTED,
      phone_verified: true,
    },
    { upsert: true },
  );
  console.log('✅ Admin user created: admin@campusguide.vn / Admin123!');

  // Create second admin (BR-50: min 2 admins)
  await userModel.findOneAndUpdate(
    { email: 'admin2@campusguide.vn' },
    {
      email: 'admin2@campusguide.vn',
      password: adminPassword,
      role: UserRole.ADMIN,
      name: 'Admin 2',
      status: UserStatus.ACTIVE,
      trust_score: 100,
      trust_level: TrustLevel.TRUSTED,
      phone_verified: true,
    },
    { upsert: true },
  );
  console.log('✅ Second admin created: admin2@campusguide.vn / Admin123!');

  // Create test customer
  const customerPassword = await bcrypt.hash('Customer123!', 12);
  await userModel.findOneAndUpdate(
    { email: 'customer@test.com' },
    {
      email: 'customer@test.com',
      password: customerPassword,
      role: UserRole.CUSTOMER,
      name: 'Test Customer',
      status: UserStatus.ACTIVE,
      trust_score: 10,
      trust_level: TrustLevel.NEW,
    },
    { upsert: true },
  );
  console.log('✅ Test customer: customer@test.com / Customer123!');

  // Create test vendor
  const vendorPassword = await bcrypt.hash('Vendor123!', 12);
  await userModel.findOneAndUpdate(
    { email: 'vendor@test.com' },
    {
      email: 'vendor@test.com',
      password: vendorPassword,
      role: UserRole.VENDOR,
      name: 'Test Vendor',
      phone: '0912345678',
      phone_verified: true,
      status: UserStatus.ACTIVE,
      trust_score: 20,
      trust_level: TrustLevel.NEW,
    },
    { upsert: true },
  );
  console.log('✅ Test vendor: vendor@test.com / Vendor123!');

  // Create categories
  const categories = [
    { name: 'Ăn uống', description: 'Nhà hàng, quán ăn, cà phê' },
    { name: 'Mua sắm', description: 'Cửa hàng, siêu thị, tạp hóa' },
    { name: 'Dịch vụ', description: 'Sửa chữa, giặt ủi, photocopy' },
    { name: 'Giải trí', description: 'Karaoke, game, thể thao' },
    { name: 'Học tập', description: 'Thư viện, quán cafe study' },
  ];

  for (const cat of categories) {
    await categoryModel.findOneAndUpdate({ name: cat.name }, cat, { upsert: true });
  }
  console.log(`✅ ${categories.length} categories created`);

  // Create tags
  const tags = [
    'Phở', 'Bún', 'Cơm', 'Cà phê', 'Trà sữa', 'Ăn vặt',
    'Rẻ', 'Sinh viên', 'Ngon', 'View đẹp', 'Mở khuya', 'Wifi miễn phí',
  ];

  for (const tagName of tags) {
    await tagModel.findOneAndUpdate({ name: tagName }, { name: tagName, visible: true }, { upsert: true });
  }
  console.log(`✅ ${tags.length} tags created`);

  // Get user IDs for created_by
  const customerUser = await userModel.findOne({ email: 'customer@test.com' });
  const vendorUser = await userModel.findOne({ email: 'vendor@test.com' });

  // Create sample locations
  const sampleLocations = [
    {
      name: 'Phở Thìn Hòa Lạc',
      description: 'Quán phở nổi tiếng với hơn 20 năm kinh nghiệm. Phở bò tái, phở gà đều ngon.',
      coordinates: { type: 'Point', coordinates: [105.5240, 21.0381] },
      address: 'Khu Công nghệ cao Hòa Lạc, Thạch Thất, Hà Nội',
      images: ['https://placehold.co/400x300?text=Pho+Thin'],
      source: LocationSource.CUSTOMER,
      status: LocationStatus.PUBLISHED,
      tags: ['Phở', 'Ngon', 'Sinh viên'],
      view_count: 150,
      avg_rating: 4.5,
      review_count: 12,
      created_by: customerUser?._id?.toString() || 'seed',
      hours_of_operation: '06:00 - 22:00',
    },
    {
      name: 'Cà phê The Coffee House',
      description: 'Chuỗi cà phê nổi tiếng, không gian thoáng mát, phù hợp học nhóm.',
      coordinates: { type: 'Point', coordinates: [105.5260, 21.0400] },
      address: 'Tầng 1, Tòa A, Khu CNC Hòa Lạc',
      images: ['https://placehold.co/400x300?text=Coffee+House'],
      source: LocationSource.VENDOR,
      status: LocationStatus.PUBLISHED,
      tags: ['Cà phê', 'Wifi miễn phí', 'View đẹp'],
      view_count: 200,
      avg_rating: 4.2,
      review_count: 8,
      created_by: vendorUser?._id?.toString() || 'seed',
      owner_id: vendorUser?._id?.toString(),
      hours_of_operation: '07:00 - 23:00',
    },
    {
      name: 'Bún chả Hương Liên',
      description: 'Bún chả Obama nổi tiếng. Đồ ăn ngon, giá hợp lý cho sinh viên.',
      coordinates: { type: 'Point', coordinates: [105.5220, 21.0370] },
      address: '123 Đường Hòa Lạc, Thạch Thất',
      images: ['https://placehold.co/400x300?text=Bun+Cha'],
      source: LocationSource.CUSTOMER,
      status: LocationStatus.SUBMITTED,
      tags: ['Bún', 'Ngon', 'Rẻ'],
      view_count: 50,
      avg_rating: 4.8,
      review_count: 5,
      created_by: customerUser?._id?.toString() || 'seed',
      hours_of_operation: '10:00 - 21:00',
    },
  ];

  for (const loc of sampleLocations) {
    await locationModel.findOneAndUpdate({ name: loc.name }, loc, { upsert: true });
  }
  console.log(`✅ ${sampleLocations.length} sample locations created`);

  console.log('\n🎉 Seed completed!');
  await app.close();
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
