CREATE TABLE `audit_logs` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned,
	`action` varchar(64) NOT NULL,
	`entity` varchar(64),
	`entity_id` varchar(64),
	`meta` json,
	`ip` varchar(64),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `evaluasi` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`kode` varchar(20) NOT NULL,
	`kinerja_id` bigint unsigned NOT NULL,
	`evaluator_id` bigint unsigned,
	`tanggal` date NOT NULL,
	`predikat` enum('sangat_baik','baik','cukup','kurang') NOT NULL,
	`hasil_evaluasi` text NOT NULL,
	`keterangan` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `evaluasi_id` PRIMARY KEY(`id`),
	CONSTRAINT `evaluasi_kode_unique` UNIQUE(`kode`),
	CONSTRAINT `evaluasi_kinerja_id_unique` UNIQUE(`kinerja_id`)
);
--> statement-breakpoint
CREATE TABLE `golongan` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`kode` varchar(20) NOT NULL,
	`nama` varchar(50) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `golongan_id` PRIMARY KEY(`id`),
	CONSTRAINT `golongan_kode_unique` UNIQUE(`kode`),
	CONSTRAINT `golongan_nama_unique` UNIQUE(`nama`)
);
--> statement-breakpoint
CREATE TABLE `jabatan` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`kode` varchar(20) NOT NULL,
	`nama` varchar(150) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `jabatan_id` PRIMARY KEY(`id`),
	CONSTRAINT `jabatan_kode_unique` UNIQUE(`kode`),
	CONSTRAINT `jabatan_nama_unique` UNIQUE(`nama`)
);
--> statement-breakpoint
CREATE TABLE `kinerja` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`kode` varchar(20) NOT NULL,
	`pegawai_id` bigint unsigned NOT NULL,
	`tanggal` datetime NOT NULL,
	`deskripsi_pekerjaan` text NOT NULL,
	`hasil_pekerjaan` text NOT NULL,
	`keterangan` text,
	`lampiran_path` varchar(255),
	`status` enum('menunggu','diterima','ditolak') NOT NULL DEFAULT 'menunggu',
	`alasan_penolakan` text,
	`verified_by` bigint unsigned,
	`verified_at` datetime,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `kinerja_id` PRIMARY KEY(`id`),
	CONSTRAINT `kinerja_kode_unique` UNIQUE(`kode`)
);
--> statement-breakpoint
CREATE TABLE `login_attempts` (
	`key` varchar(191) NOT NULL,
	`count` int NOT NULL DEFAULT 0,
	`reset_at` datetime NOT NULL,
	CONSTRAINT `login_attempts_key` PRIMARY KEY(`key`)
);
--> statement-breakpoint
CREATE TABLE `pangkat` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`kode` varchar(20) NOT NULL,
	`nama` varchar(150) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `pangkat_id` PRIMARY KEY(`id`),
	CONSTRAINT `pangkat_kode_unique` UNIQUE(`kode`),
	CONSTRAINT `pangkat_nama_unique` UNIQUE(`nama`)
);
--> statement-breakpoint
CREATE TABLE `pegawai` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`nip` char(18) NOT NULL,
	`nama` varchar(150) NOT NULL,
	`tempat_lahir` varchar(100),
	`tanggal_lahir` date,
	`jenis_kelamin` enum('L','P') NOT NULL,
	`agama` varchar(30),
	`status_perkawinan` varchar(30),
	`alamat` text,
	`no_telp` varchar(20),
	`pendidikan_terakhir` varchar(50),
	`foto_path` varchar(255),
	`jabatan_id` bigint unsigned,
	`pangkat_id` bigint unsigned,
	`golongan_id` bigint unsigned,
	`wilayah_binaan_id` bigint unsigned,
	`deleted_at` datetime,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `pegawai_id` PRIMARY KEY(`id`),
	CONSTRAINT `pegawai_user_id_unique` UNIQUE(`user_id`),
	CONSTRAINT `pegawai_nip_unique` UNIQUE(`nip`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` varchar(64) NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`expires_at` datetime NOT NULL,
	`ip` varchar(64),
	`user_agent` varchar(255),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`kode_pegawai` varchar(32) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`role` enum('admin','pegawai','pimpinan') NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`must_change_password` boolean NOT NULL DEFAULT true,
	`last_login_at` datetime,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_kode_pegawai_unique` UNIQUE(`kode_pegawai`)
);
--> statement-breakpoint
CREATE TABLE `wilayah_binaan` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`kode` varchar(20) NOT NULL,
	`nama` varchar(150) NOT NULL,
	`kecamatan` varchar(100),
	`kabupaten` varchar(100),
	`kode_pos` varchar(10),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `wilayah_binaan_id` PRIMARY KEY(`id`),
	CONSTRAINT `wilayah_binaan_kode_unique` UNIQUE(`kode`),
	CONSTRAINT `wilayah_binaan_nama_unique` UNIQUE(`nama`)
);
--> statement-breakpoint
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `evaluasi` ADD CONSTRAINT `evaluasi_kinerja_id_kinerja_id_fk` FOREIGN KEY (`kinerja_id`) REFERENCES `kinerja`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `evaluasi` ADD CONSTRAINT `evaluasi_evaluator_id_users_id_fk` FOREIGN KEY (`evaluator_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `kinerja` ADD CONSTRAINT `kinerja_pegawai_id_pegawai_id_fk` FOREIGN KEY (`pegawai_id`) REFERENCES `pegawai`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `kinerja` ADD CONSTRAINT `kinerja_verified_by_users_id_fk` FOREIGN KEY (`verified_by`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `pegawai` ADD CONSTRAINT `pegawai_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `pegawai` ADD CONSTRAINT `pegawai_jabatan_id_jabatan_id_fk` FOREIGN KEY (`jabatan_id`) REFERENCES `jabatan`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `pegawai` ADD CONSTRAINT `pegawai_pangkat_id_pangkat_id_fk` FOREIGN KEY (`pangkat_id`) REFERENCES `pangkat`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `pegawai` ADD CONSTRAINT `pegawai_golongan_id_golongan_id_fk` FOREIGN KEY (`golongan_id`) REFERENCES `golongan`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `pegawai` ADD CONSTRAINT `pegawai_wilayah_binaan_id_wilayah_binaan_id_fk` FOREIGN KEY (`wilayah_binaan_id`) REFERENCES `wilayah_binaan`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `audit_user_idx` ON `audit_logs` (`user_id`);--> statement-breakpoint
CREATE INDEX `audit_action_idx` ON `audit_logs` (`action`);--> statement-breakpoint
CREATE INDEX `audit_created_idx` ON `audit_logs` (`created_at`);--> statement-breakpoint
CREATE INDEX `kinerja_pegawai_tanggal_idx` ON `kinerja` (`pegawai_id`,`tanggal`);--> statement-breakpoint
CREATE INDEX `kinerja_status_idx` ON `kinerja` (`status`);--> statement-breakpoint
CREATE INDEX `kinerja_tanggal_idx` ON `kinerja` (`tanggal`);--> statement-breakpoint
CREATE INDEX `pegawai_nama_idx` ON `pegawai` (`nama`);--> statement-breakpoint
CREATE INDEX `pegawai_wilayah_idx` ON `pegawai` (`wilayah_binaan_id`);--> statement-breakpoint
CREATE INDEX `pegawai_jabatan_idx` ON `pegawai` (`jabatan_id`);--> statement-breakpoint
CREATE INDEX `sessions_user_idx` ON `sessions` (`user_id`);