NVM_NODE := $(lastword $(sort $(wildcard $(HOME)/.nvm/versions/node/v24.*)))
ifneq ($(NVM_NODE),)
export PATH := $(NVM_NODE)/bin:$(PATH)
endif

.PHONY: install db-start db-stop db-shell server-start client-start test build catalog-pull

install:
	cd server && npm install
	cd client && npm install

db-start:
	docker compose up -d postgres

db-stop:
	docker compose down

db-shell:
	docker compose exec postgres psql -U library -d library

server-start:
	cd server && npm start

client-start:
	cd client && npm start

test:
	cd server && npm test

build:
	cd server && npm run build
	cd client && npm run build

catalog-pull:
	mkdir -p .dev-catalog
	ssh evilo-nas 'cd /volume1/Medias/doc/library && tar cf - data.js img' | tar xf - -C .dev-catalog
