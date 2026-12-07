"use strict";
// 表示範囲の取得要求を組み立て、Workerへ渡し、取得結果のカテゴリ検索を提供する。
class OverPassControl {

    constructor() {
        this.UseServer = 0;
        this.LastData = {};
        this.targetIndexes = new WeakMap();
    }

    getRetryCount() {
        if (Conf.dataSource?.url) return 0;
        return Math.max(0, Conf.system.OverPassServer.length - 1);
    }

    acquisition(targets, zoom) {
        const config = mapDataConfigForDevice(Conf.system.MapData, isMapDataMobileDevice());
        return planOsmAcquisition(Conf.osm, config, targets, zoom);
    }

    async get(targets, progress, zoom = map.getZoom(), acquisitionZoom = zoom) {
        const LL = GeoCont.get_L();
        const request = this.acquisition(targets,acquisitionZoom);
        if(!request.selectors.length)return this.LastData={geojson:[],targets:[]};
        const url = Conf.dataSource?.url || overpassQueryURL(Conf.system.OverPassServer[this.UseServer], request.selectors, LL);
        try {
            const size = map.getSize();
            this.LastData = await this.runDataWorker({url,osm:request.osm,config:request.config,zoom,
                viewport:[size.x ?? size.width,size.y ?? size.height]},progress);
            return this.LastData;
        } catch (error) {
            try { error.requestServer = new URL(url).hostname; } catch (_) {}
            this.UseServer = (this.UseServer+1)%Conf.system.OverPassServer.length;
            // The index already points to the next attempt, not the failed server.
            if (!Conf.dataSource?.url) {
                try {
                    error.retryServer = new URL(Conf.system.OverPassServer[this.UseServer]).hostname;
                    // Retry-After applies to the failed service, not a different host.
                    error.retryNextServer = error.retryServer !== error.requestServer &&
                        (error.retryable === true || [403, 406, 429].includes(error.status));
                    if (error.retryNextServer) error.retryable = true;
                }
                catch (_) { /* Keep the original failure if the endpoint is invalid. */ }
            }
            throw error;
        }
    }

    convertData(osmxml) {
        return this.runDataWorker({osmxml,osm:Conf.osm});
    }

    runDataWorker(request, progress) {
        return MapDataWorkerClient.run(request, { progress,
            stage: stage => {
                const key = { parsing: 'loading_parse', converting: 'loading_convert',
                    classifying: 'loading_classify', simplifying: 'loading_simplify' }[stage];
                winCont.modal_text(glot.get(key || 'loading_prepare'), false);
            } });
    }

    classifier() {
        const osm = typeof Conf === 'undefined' ? {} : Conf.osm || {};
        if (!this.osmClassifier || this.osmClassifier.osm !== osm) this.osmClassifier = new OsmClassifier(osm);
        return this.osmClassifier;
    }
    attachBuildingRelations(features, osm) { return this.classifier().attachBuildingRelations(features, osm); }
    hasNegativeLevel(feature) { return this.classifier().hasNegativeLevel(feature); }
    isUnderground(feature) { return this.classifier().isUnderground(feature); }
    set_targets(features) { return this.classifier().set_targets(features); }

    get_target(ovanswer, target) {
        if (!ovanswer || !Array.isArray(ovanswer.geojson) || !Array.isArray(ovanswer.targets)) return [];
        let index = this.targetIndexes.get(ovanswer);
        if (!index) {
            index = new Map();
            ovanswer.geojson.forEach((feature, i) => {
                if (this.isUnderground(feature)) return;
                for (const key of new Set((ovanswer.targets[i] || []).map(String))) {
                    if (!index.has(key)) index.set(key, []);
                    index.get(key).push(feature);
                }
            });
            this.targetIndexes.set(ovanswer, index);
        }
        // Keep the previous API: callers receive their own array, in source order.
        const features = index.get(String(target)) || [];
        if (target !== 'tactile_paving') return features.slice();
        // Treat the recorded paving as an overlay, independent of the road or entrance it belongs to.
        return features.map(feature => {
            let geometry = feature.geometry;
            if (geometry.type === 'Point') {
                const [lon, lat] = geometry.coordinates;
                const dy = 1.2 / 111319.49;
                const dx = dy / Math.max(.01, Math.cos(lat * Math.PI / 180));
                geometry = { type: 'Polygon', coordinates: [[
                    [lon - dx, lat - dy], [lon + dx, lat - dy], [lon + dx, lat + dy],
                    [lon - dx, lat + dy], [lon - dx, lat - dy]
                ]] };
            }
            return { ...feature, id: `tactile-paving:${feature.id}`, geometry,
                properties: { tactile_paving: 'yes', layer: feature.properties.layer } };
        });
    }

    clear() {
        this.targetIndexes = new WeakMap();
        this.LastData = {};
    }
}
