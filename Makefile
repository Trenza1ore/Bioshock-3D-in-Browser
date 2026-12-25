PYTHON ?= python3
NODE ?= node
ifndef VERSION
VERSION := $(shell $(PYTHON) dev/version.py)
endif
export VERSION
NAME := BioShock3D-$(VERSION)
HTML := outputs/$(NAME).html
PORT ?= 8000

.PHONY: all build check test verify release serve clean help
all: build

build:
	$(PYTHON) dev/distribution.py

check:
	$(PYTHON) dev/items.py
	@for f in dist/*.js dev/*.cjs dev/compare_graphics/*.cjs; do $(NODE) --check "$$f" || exit 1; done

test: check build
	COMPASS=1 MOTION=1 $(NODE) dev/smoke.cjs "$(HTML)"
	$(NODE) dev/input.cjs "$(HTML)"

verify: test
	REVIVAL=all $(NODE) dev/smoke.cjs "$(HTML)"
	REVIVAL=chamber $(NODE) dev/smoke.cjs "$(HTML)"
	COMBAT=original $(NODE) dev/smoke.cjs "$(HTML)"
	COMBAT=enhanced $(NODE) dev/smoke.cjs "$(HTML)"
	LEVELS=1 $(NODE) dev/smoke.cjs "$(HTML)"
	PASSAGES=1 TONIC=1 HACK5A=1 $(NODE) dev/smoke.cjs "$(HTML)"

release: test
	cd outputs && sha256sum -c SHA256SUMS

serve:
	$(PYTHON) -m http.server $(PORT) --bind 127.0.0.1 --directory dist

clean:
	rm -rf outputs

help:
	@echo 'build    Offline HTML, static site ZIP and checksums'
	@echo 'apk      Build unsigned standard and compatibility APKs (see android/)'
	@echo 'serve    Local site on 127.0.0.1 (PORT=8000)'
	@echo 'test     Static checks and browser worker/input tests'
	@echo 'verify   Also test maps, objectives, hacking and tonics'
	@echo 'release  Build, test and verify the release files'
	@echo 'clean    Remove generated files'

.PHONY: apk apk-standard apk-compat
apk: apk-standard apk-compat
apk-standard apk-compat: build
	$(PYTHON) android/build.py $(@:apk-%=%) "$(HTML)"
