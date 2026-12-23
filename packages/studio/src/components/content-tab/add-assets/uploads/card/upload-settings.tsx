import { useState } from "react";
import { classes } from "../../../../../utils/classes";
import Icon from "../../../../../ui/icon";
import ButtonPill from "../../../../../ui/button-pill";
import { UserAssetUpload } from "../../../../../types/user-upload";
import { InputToggle } from "../../../../../ui/inputs/input-toggle";
import { InputCheckbox } from "../../../../../ui/inputs/input-checkbox";
import { LoadingSpinner } from "../../../../../ui/loading-spinner";

type UploadSettings = {
  data: UserAssetUpload;
  optimize3DModel: (compressionOptions: any, optimEnabled: boolean) => void;
  onClose: () => void;
};

export function UploadSettings({
  data,
  optimize3DModel,
  onClose,
}: UploadSettings) {
  //

  const [loading, setLoading] = useState(false);

  const [optimEnabled, setOptimEnabled] = useState(data?.optimEnabled ?? true);

  const fetchedOptimiseParam = data?.optimiseParam ?? {
    useWeld: true,
    useDraco: true,
    useMeshOpt: true,
  };

  const [optimiseParam, setOptimizeParam] = useState(fetchedOptimiseParam);

  const handleSave = async () => {
    //
    if (!isChanged) {
      onClose();
      return;
    }

    try {
      setLoading(true);

      await optimize3DModel(optimiseParam, optimEnabled);

      setLoading(false);
      onClose();
    } catch (error) {
      setLoading(false);
      console.error(error);
    }
  };

  const isChanged = Object.keys(optimiseParam).some(
    (key) => optimiseParam[key] !== fetchedOptimiseParam[key]
  );

  return (
    <div className="flex w-[230px] flex-col px-1 pb-2">
      <button type="button" className="studio-tool studio-tool-small absolute right-1 top-1" onClick={onClose}>
        <span className="u-visually-hidden">Close settings modal</span>
        <Icon id="close" width={14} height={14} />
      </button>

      <h2 className="mb-2 truncate border-b border-studio-line pb-2 pr-7 text-[13px] font-semibold leading-[18px] text-studio-text">{data.name}</h2>

      <div className="w-full">
        <InputToggle
          label="Geometry Optimization"
          value={optimEnabled}
          name={"compressEnabled"}
          onChange={(val) => {
            const checked = val.target.checked;

            setOptimizeParam({
              useWeld: checked,
              useDraco: checked,
              useMeshOpt: checked,
            });

            setOptimEnabled(checked);
          }}
        />

        {optimEnabled && (
          <>
            <InputCheckbox
              label="Welding"
              defaultChecked={!!optimiseParam?.useWeld}
              name={"meshCompress"}
              onChange={(e) => {
                setOptimizeParam({
                  ...optimiseParam,
                  useWeld: e.target.checked,
                });
              }}
            />

            <InputCheckbox
              label="Draco compression"
              defaultChecked={!!optimiseParam?.useDraco}
              name={"texCompress"}
              onChange={(e) => {
                setOptimizeParam({
                  ...optimiseParam,
                  useDraco: e.target.checked,
                });
              }}
            />

            <InputCheckbox
              label="Mesh Optimizer"
              defaultChecked={!!optimiseParam?.useMeshOpt}
              name={"texCompress"}
              onChange={(e) => {
                setOptimizeParam({
                  ...optimiseParam,
                  useMeshOpt: e.target.checked,
                });
              }}
            />
          </>
        )}
      </div>

      <ButtonPill
        label={loading ? "Saving" : "Save"}
        onClick={handleSave}
        className="mt-3"
        size="m"
      >
        {loading ? <LoadingSpinner width={14} height={14} /> : null}
      </ButtonPill>
    </div>
  );
}
