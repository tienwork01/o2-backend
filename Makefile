.PHONY: clean-unused-packages

APP_NAME=o2skin-backend
DOCKER_DEV=./docker/developer/docker-compose.dev.yml
DB_NAME=o2skin-postgres

all:
	npm run start:dev

apply:
	npx prisma generate
	npx prisma migrate deploy
	npx prisma db seed

# prisma commands
generate:
	npx prisma generate

migrate:
	npx prisma migrate dev $(name)

migrate-up:
	npx prisma migrate deploy

migrate-down:
	npx prisma migrate reset

migrate-status:
	npx prisma migrate status

seed:
	npx prisma db seed

category:
	npx ts-node prisma/2_seed_category.ts

staff:
	npx ts-node prisma/3_seed_staff.ts

customer:
	npx ts-node prisma/4_seed_customer.ts

platform:
	npx ts-node prisma/5_seed_platform.ts

work_shift:
	npx ts-node prisma/6_seed_work_shift.ts

update_form_v2:
	npx ts-node prisma/38_seed_information_collection_forms_v2.ts
	npx ts-node prisma/37_seed_medical_record_forms_v2.ts
	npx ts-node prisma/39_seed_checkup_result_forms_v2.ts

update_form:
	npx ts-node prisma/23_seed_medical_record_forms.ts
	npx ts-node prisma/24_seed_information_collection_forms.ts
	npx ts-node prisma/27_seed_checkup_result_forms.ts
	npx ts-node prisma/28_seed_outpatient_medical_record_forms.ts
	npx ts-node prisma/29_seed_notification_template.ts
	npx ts-node prisma/36_seed_outpatient_medical_record_forms_v2.ts
	npx ts-node prisma/38_seed_information_collection_forms_v2.ts
	npx ts-node prisma/37_seed_medical_record_forms_v2.ts
	npx ts-node prisma/39_seed_checkup_result_forms_v2.ts

seed-default:
	npx ts-node prisma/2_seed_category.ts
	npx ts-node prisma/8_seed_product_category.ts
	npx ts-node prisma/9_seed_products.ts
	npx ts-node prisma/3_seed_staff.ts
	npx ts-node prisma/4_seed_customer.ts
	npx ts-node prisma/5_seed_platform.ts
	npx ts-node prisma/6_seed_work_shift.ts
	npx ts-node prisma/10_seed_prices.ts
	npx ts-node prisma/11_seed_commissions.ts
	npx ts-node prisma/12_seed_loyalties.ts
	npx ts-node prisma/22_seed_clinic.ts
	npx ts-node prisma/23_seed_medical_record_forms.ts
	npx ts-node prisma/24_seed_information_collection_forms.ts
	npx ts-node prisma/25_seed_service_wallet.ts
	npx ts-node prisma/26_seed_service_usage.ts
	npx ts-node prisma/21_seed_permission_screen.ts
	npx ts-node prisma/27_seed_checkup_result_forms.ts
	npx ts-node prisma/28_seed_outpatient_medical_record_forms.ts
	npx ts-node prisma/29_seed_notification_template.ts
	npx ts-node prisma/30_seed_report.ts
	npx ts-node prisma/34_seed_promotion.ts
	npx ts-node prisma/36_seed_outpatient_medical_record_forms_v2.ts
	
seed-warehouse: 
	npx ts-node prisma/16_seed_product_stocks.ts
	npx ts-node prisma/17_seed_barcodes.ts
	npx ts-node prisma/13_seed_orders.ts
	npx ts-node prisma/14_seed_return_orders.ts
	npx ts-node prisma/15_seed_export_requests.ts
	npx ts-node prisma/18_seed_export_transactions.ts
	npx ts-node prisma/19_seed_export_transaction_items.ts
	npx ts-node prisma/20_seed_import_requests.ts
	npx ts-node prisma/23_seed_forms.ts

seed-province:
	npx ts-node prisma/40_seed_province_v2.ts

seed-lead:
	npx ts-node prisma/37_seed_lead_status.ts

seed-branch-with-geocoding:
	npx ts-node prisma/41_seed_branch_with_geocoding.ts


resource:
	npx nest generate resource $(name)

# Add proto files input here
proto_files = src/protos/customer-services.proto src/protos/order-services.proto src/protos/product-services.proto src/protos/warehouse-services.proto src/protos/schedule-services.proto src/protos/form-services.proto src/protos/clinic-services.proto src/protos/auth-services.proto src/protos/complaint-services.proto src/protos/notification-services.proto src/protos/report-services.proto src/protos/promotion-services.proto src/protos/purchasing-services.proto src/protos/integration-services.proto src/protos/upload-services.proto src/protos/category-services.proto
out = ./src/protos/gen
# sudo apt-get install -y protobuf-compiler
# Run this to use make proto: export PATH=$PATH:$(pwd)/node_modules/.bin
# example: make --always-make proto proto_files=src/proto/grpc.proto out=./src/proto/gen

proto:
	protoc -I . -I thirdparty/protovalidate \
	--plugin=node_modules/.bin/protoc-es-plugin \
	--plugin=node_modules/.bin/protoc-gen-validate \
	--es_out $(out) --es_opt target=ts \
	--validate_out $(out) --validate_opt target=ts \
	$(proto_files)

# docker commands
build-docker:
	docker compose build

init-dev:
	docker compose -f $(DOCKER_DEV) up --build -d
	
log:
	docker logs -f $(APP_NAME)

up:
	docker compose -f $(DOCKER_DEV)  up -d

remove-all:
	docker rm $$(docker ps -aq)

stop:
	docker compose stop

stop-all:
	docker stop $$(docker ps -aq)

down-all:
	docker down $$(docker ps -aq)

connect-db:
	docker exec -it $(DB_NAME) bash

login-db:
	docker exec -it $(DB_NAME) psql -U o2skin_username -d o2skin_db

connect-redis:
	docker exec -it redis sh

connect:
	docker exec -it $(APP_NAME) bash

# combo
restart:
	make stop-all
	make remove-all
	make build-docker
	make up
	make connect

# format code
format:
	npm run lint:fix

# uninstall unused packages
clean-unused-packages:
	@echo "Cài đặt depcheck nếu chưa có..."
	@npm list -g depcheck || npm install -g depcheck
	@echo "Kiểm tra các packages không sử dụng..."
	@UNUSED=$$(depcheck | grep 'Unused dependencies' -A 1 | tail -n 1); \
	if [ -n "$$UNUSED" ]; then \
		echo "Đang gỡ bỏ các packages không sử dụng: $$UNUSED"; \
		for pkg in $$UNUSED; do \
			npm uninstall $$pkg; \
		done; \
	else \
		echo "Không có packages không sử dụng."; \
	fi

# Tools
modules-generate:
	node tools/main.js