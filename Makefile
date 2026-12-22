PYTHON ?= python
PORT   ?= 8000
VENDOR := booth/frontend/vendor/.ok

.DEFAULT_GOAL := up
.PHONY: up make-up setup help

## make up      - serve the booth on http://localhost:$(PORT) and open the browser (Ctrl+C to stop)
up: $(VENDOR)
	$(PYTHON) booth/backend/serve.py $(PORT)

## make make-up - alias for `make up`
make-up: up

## make setup   - download the hand-tracking files (runs automatically the first time)
setup: $(VENDOR)

$(VENDOR):
	$(PYTHON) booth/backend/setup.py

## make help    - list targets
help:
	@echo "make up [PORT=8000]   start the booth at http://localhost:8000 (Ctrl+C to stop)"
	@echo "make setup            download hand-tracking files (first run only)"
