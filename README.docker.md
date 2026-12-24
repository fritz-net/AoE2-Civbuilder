# AoE2-Civbuilder Docker Usage Guide

This guide explains how to build and run AoE2-Civbuilder using Docker. For general project information, features, and architecture, see the main [`README.md`](README.md:1).

---

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) installed on your system, or preferably [Podman](https://podman.io/) (with optional Podman Desktop UI) since its open source.
- About 1.1 GB of free memory for the container per mod that is being created, see [`README.md`](README.md#requirements).

---

## Dockerfiles Overview

AoE2-Civbuilder provides two Dockerfiles for different use cases:

- [`Dockerfile.build-cpp`](Dockerfile.build-cpp:1):
  Builds the C++ components (the genieutils  for .dat file editing) from source inside the container. Use this if you want to ensure the latest C++ code is compiled or if you are developing/updating the C++/genie parts.

- [`Dockerfile.build-cpp`](Dockerfile.build-cpp:1):
  Uses precompiled C++ binaries (the genieutils). Use this for faster builds if you do not need to recompile the C++ code.

---

## Using Pre-built Docker Images

Pre-built Docker images are automatically published to GitHub Container Registry (ghcr.io) with each release.

**Pull and run the latest release:**
```sh
docker pull ghcr.io/fritz-net/aoe2-civbuilder:latest
docker run -p 4000:4000 ghcr.io/fritz-net/aoe2-civbuilder:latest
```

**Pull and run a specific version:**
```sh
docker pull ghcr.io/fritz-net/aoe2-civbuilder:v1.0.0
docker run -p 4000:4000 ghcr.io/fritz-net/aoe2-civbuilder:v1.0.0
```

---

## Building and Running

### 1. Using `Dockerfile.build-cpp`

**Build the image:**
```sh
git submodule update --init --recursive # once every now and then is enough

docker build -f Dockerfile.build-cpp -t aoe2-civbuilder:build-cpp .
```

**Run the container:**
```sh
docker run -p 4000:4000 aoe2-civbuilder:build-cpp
```

**Build and Run the image:**
```sh
docker build -t aoe2-civbuilder:build-cpp -f Dockerfile.build-cpp . && docker run --rm -e CIVBUILDER_HOSTNAME=http://localhost:4000 -p 4000:4000 aoe2-civbuilder:build-cpp
```

**Run the container:**
```sh
docker run -p 4000:4000 aoe2-civbuilder:build-cpp

# if u like to adjust the links
docker run -p 4000:4000 -e CIVBUILDER_HOSTNAME=http://localhost:4000/ aoe2-civbuilder:build-cpp 
```

---

## Accessing the Application

Once the container is running, access AoE2-Civbuilder at:  
[http://localhost:4000/civbuilder](http://localhost:4000/civbuilder)

---

## Data Persistence and Volumes

To persist user-generated mods or other data, you can mount a local directory to the container. For example:

```sh
docker run -p 4000:4000 -v $(pwd)/modding/requested_mods:/app/modding/requested_mods aoe2-civbuilder:build-cpp
```

Adjust the paths as you want for your environment.

The server runs as user `node` (uid 1000), not as root. If the directory or volume belongs to another user, the server stops at startup with a message. Change the owner once:

```sh
sudo chown -R 1000:1000 modding/requested_mods
```

Finished mods are deleted after 24 hours, because they are only needed for the download. Set `MOD_RETENTION_HOURS` to another number of hours, or to `0` to keep them forever. Each mod needs at least 13 MB. Drafts are not deleted, they are stored in `/tmp/civbuilder` in the container.

---

## Public Servers

- Limit the memory and the rights of the container, for example:
  ```sh
  docker run -p 127.0.0.1:4000:4000 --memory 4g --cap-drop ALL --security-opt no-new-privileges aoe2-civbuilder:build-cpp
  ```
- Put a reverse proxy with HTTPS and a request limit per client in front of it. The server itself has no limit per client.
- `MAX_PARALLEL_MODS` sets how many mods are created at the same time (default 2, about 1.1 GB of memory each). Up to 20 more requests wait, the next ones get status 503.

---

## Environment Variables and Ports

- The default exposed port is **4000**. You can change the host port mapping if needed (e.g., `-p 8080:4000`).
- to set a different hostname then `https://krakenmeister.com/civbuilder`, use the `CIVBUILDER_HOSTNAME` environment variable:
```sh
docker run -p 4000:4000 -e CIVBUILDER_HOSTNAME=http://localhost:4000/ aoe2-civbuilder:build-cpp
```
- the server listens on all network interfaces. Outside of a container, `CIVBUILDER_LISTEN=127.0.0.1` limits it to the own machine.

---

## Additional Notes

- For development or debugging, you may want to mount the entire project directory as a volume.
- If you need to recompile the C++ code, use [`Dockerfile.build-cpp`](Dockerfile.build-cpp:1).
- For faster startup and if you do not need to modify C++ code, use [`Dockerfile.build-cpp`](Dockerfile.build-cpp:1).

---

For further details on project structure, features, or troubleshooting, see the main [`README.md`](README.md:1).