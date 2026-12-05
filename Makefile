.PHONY: check build test lint typecheck demo

check: typecheck test build

build:
	npm run build

test:
	npm test

lint:
	npm run lint

typecheck:
	npm run typecheck

demo:
	npm run demo
