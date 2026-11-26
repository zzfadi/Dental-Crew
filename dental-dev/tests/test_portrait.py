import io
from PIL import Image

from .test_backend import Base, DENTIST, FRONT, reply


def jpeg(color):
    stream = io.BytesIO()
    Image.new("RGB", (130, 160), color).save(stream, "JPEG")
    return stream.getvalue()


def design():
    return {"title": "Moon mask", "caption": "A candlelit masquerade.",
            "layers": [{"shape": "ellipse", "points": [[120 + 90*i, 240], [390 + 90*i, 550]],
                        "color": "#ffc21c", "opacity": .8, "blur": 4} for i in range(4)]}


class TestPortrait(Base):
    def submission(self, **changes):
        return {"user_id": DENTIST, "look": "Lantern keeper", "face": jpeg("navy"),
                "provider_notice_ack": True, "consent": True, **changes}

    async def test_job_reads_selected_sources_and_saves_model_design(self):
        async def artist(key, prompt, rid):
            directory = self.app.engine.run_dir(rid)
            self.assertIn(str(directory / "face.jpg"), prompt)
            self.assertIn(str(directory / "xray.jpg"), prompt)
            self.assertIn("===== Skill halloween-content, follow it (in this message; do not open it) =====", prompt)
            self.assertNotIn("SKILL.md", prompt)
            self.assertIn("Lantern keeper", prompt)
            self.assertNotIn("data:image", prompt)
            return reply(design())
        self.ctx.turns.script = artist
        body = self.submission(patient_id="P-002", xray_image_id="IMG-002")
        code, r = await self.form("/halloween/portraits", body)
        self.assertEqual(code, 202, r)
        run = await self.finished(r["run"]["id"])
        self.assertEqual(run["state"], "succeeded", run)
        self.assertEqual(self.ctx.turns.calls[-1]["agent"], "pumpkin-artist")
        self.assertTrue(run["job_id"])
        folder = self.app.engine.run_dir(run["id"])
        self.assertFalse((folder / "face.jpg").exists())
        self.assertFalse((folder / "xray.jpg").exists())
        hid = run["output"]["id"]
        status, data = await self.get(f"/halloween/{hid}/portrait")
        self.assertEqual(status, 200)
        self.assertEqual((data["type"], data["cache"]), ("image/jpeg", "no-store"))
        pixels = data["bytes"]
        with Image.open(io.BytesIO(pixels)) as image:
            self.assertEqual(image.size, (130, 160))
            self.assertGreater(image.getpixel((60, 55))[0], image.getpixel((2, 2))[0] + 80)
        await self.post(f"/halloween/{hid}/reject", {"user_id": DENTIST})
        self.assertFalse(folder.exists())  # discard takes the whole run folder
        self.assertEqual((await self.get(f"/halloween/{hid}/portrait"))[0], 404)

    async def test_swept_portrait_says_expired(self):
        async def artist(*_):
            return reply(design())
        self.ctx.turns.script = artist
        code, r = await self.form("/halloween/portraits", self.submission(patient_id="P-002", xray_image_id="IMG-002"))
        self.assertEqual(code, 202, r)
        run = await self.finished(r["run"]["id"])
        hid = run["output"]["id"]
        async with self.app.store.lock:
            runs = self.app.store.get("runs")
            del runs[run["id"]]
            self.app.store.put("runs", runs)  # what Engine.sweep does past 30 days
        self.assertFalse(self.app.engine.run_dir(run["id"]).exists())
        status, data = await self.get(f"/halloween/{hid}/portrait")
        self.assertEqual((status, data["code"]), (404, "portrait_expired"))

    async def test_requires_consent_role_own_chart_and_valid_files(self):
        for changes, status in [({"consent":False},403), ({"provider_notice_ack":False},403),
                                ({"user_id":FRONT},403), ({"face":b"bad"},400), ({"look":"bad"},400),
                                ({"patient_id":"P-001","xray_image_id":"IMG-001"},403),
                                ({"patient_id":"P-002","xray_image_id":"IMG-001"},400)]:
            code, _ = await self.form("/halloween/portraits",self.submission(**changes))
            self.assertEqual(code,status,changes)
        self.assertEqual(self.ctx.turns.calls, [])

    async def test_refused_face_produces_no_print(self):
        self.scripted(lambda: {"issue":"no_face"})
        code, r = await self.form("/halloween/portraits", self.submission())
        self.assertEqual(code, 202)
        run = await self.finished(r["run"]["id"])
        self.assertEqual(run["state"], "failed")
        self.assertIn("visible face", run["error"]["message"])
        self.assertNotIn("X-ray reference (open)", self.ctx.turns.calls[-1]["text"])
        self.assertFalse((self.app.engine.run_dir(run["id"]) / "face.jpg").exists())
        self.assertIsNone(run["output"])

    async def test_empty_owner_and_duplicate(self):
        import asyncio
        async with self.app.store.lock:
            self.app.store.put("practice", {"providers": [], "staff": []})
        self.ctx.require_owner.owner = False
        self.assertEqual((await self.form("/halloween/portraits", self.submission(user_id="")))[0], 403)
        self.ctx.require_owner.owner = True
        wait = asyncio.Event()
        async def artist(*_):
            await wait.wait()
            return reply(design())
        self.ctx.turns.script = artist
        body = self.submission(user_id="")
        code, result = await self.form("/halloween/portraits", body)
        self.assertEqual(code, 202, result)
        self.assertEqual((await self.form("/halloween/portraits", body))[0], 409)
        rid = result["run"]["id"]
        self.assertEqual((await self.post(f"/runs/{rid}/cancel", {"user_id":""}))[0],200)
        wait.set()
        self.assertFalse((self.app.engine.run_dir(rid) / "face.jpg").exists())


class TestRawImages(Base):
    """Switch 4: images leave and enter as raw bytes (api.raw in the page), never base64 in JSON."""

    async def test_image_route_answers_bytes_and_type(self):
        s, f = await self.get("/images/IMG-001/file")
        self.assertEqual((s, f["type"], f["bytes"][:3], f["cache"]), (200, "image/jpeg", b"\xff\xd8\xff", "no-store"))

    async def test_path_outside_test_data_is_refused(self):
        for bad in ("test-data/../../../etc/hosts", "/etc/hosts", "test-data/xray/missing.jpg"):
            async with self.app.store.lock:
                pats = self.app.store.get("patients")
                next(i for i in pats["P-001"]["images"] if i["id"] == "IMG-001")["path"] = bad
                self.app.store.put("patients", pats)
            s, b = await self.get("/images/IMG-001/file")
            self.assertIn(s, (400, 404), (bad, b))
            self.assertIn(b["code"], ("outside_test_data", "file_missing", "not_in_manifest", "bad_request"), bad)

    async def test_oversize_and_bad_uploads_refused(self):
        from backend.portrait import MAX_UPLOAD
        ok = {"user_id": DENTIST, "look": "Lantern keeper", "provider_notice_ack": True, "consent": True}
        s, b = await self.form("/halloween/portraits", {**ok, "face": b"\xff" * (MAX_UPLOAD + 1)})
        self.assertEqual((s, b["code"]), (413, "too_large"))
        s, b = await self.form("/halloween/portraits", {**ok, "face": jpeg("navy"), "xray": b"\xff" * (MAX_UPLOAD + 1)})
        self.assertEqual((s, b["code"]), (413, "too_large"))
        s, b = await self.form("/halloween/portraits", {**ok, "face": jpeg("navy"), "note": "x"})
        self.assertEqual((s, b["code"]), (400, "bad_request"))  # unknown part
        s, b = await self.form("/halloween/portraits", {**ok, "look": "x" * 1001, "face": jpeg("navy")})
        self.assertEqual((s, b["code"]), (413, "too_large"))
        s, b = await self.post("/halloween/portraits", {**ok, "face": "data:image/jpeg;base64,AAAA"})
        self.assertEqual((s, b["code"]), (400, "bad_request"))  # the old JSON upload is gone
        s, b = await self.form("/halloween/portraits", {**ok, "face": b"not a jpeg"})
        self.assertEqual((s, b["code"]), (400, "bad_image"))
        self.assertEqual(self.ctx.turns.calls, [])
        self.assertEqual(self.app.store.get("runs"), {})
