# WM Keyboard Studio for Android. `make push` is the one you want: build, install on the S26 Ultra, open.
.PHONY: help push build test
help:
	@echo "make push    build, install on the S26 Ultra and open it"
	@echo "             SERIAL=... picks a device, APK=file.apk installs a ready-made file, FRESH=1 replaces a copy signed with another key"
	@echo "make build   build only, to build/wm-keyboard-studio.apk"
	@echo "make test    check push.sh and sign.sh against a stand-in for adb"
push:
	@bash ./push.sh
build:
	@bash ./build.sh
test:
	@node --test test/push.mjs
